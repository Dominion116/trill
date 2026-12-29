import { appendFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
import serveStatic from '@fastify/static'
import { lineFor, lines, needsWord, NICKNAME } from '../src/practice/feedback.ts'
import { checkPairs, knownWords, LIMIT, MIX, PASSCODE, positions, soundNames, type Position } from '../src/practice/words.ts'
import { gateway, listen } from './connectors.ts'
import type { Change, Store } from './db.ts'
import { fileReport, readReport } from './filing.ts'
import { limiter } from './limits.ts'
import { fillHead, robots, sitemap } from './pages.ts'
import { clean, label } from './scoring.ts'
import { openSpeech } from './speech.ts'

const HOUR = 3_600_000
/** The most children that one practice can have. */
const FULL = 100
const text = (max: number) => ({ type: 'string', minLength: 1, maxLength: max, pattern: '\\S' })
const sound = { enum: soundNames }, position = { enum: positions }
const word = {
  type: 'object', additionalProperties: false, required: ['word', 'pair', 'sound'],
  properties: { word: text(20), pair: text(20), sound: { type: 'string', maxLength: 4 }, art: { type: 'string', pattern: '^[\\w-]{1,30}$' } },
}
const body = (properties: object, required: string[] = []) => ({ body: { type: 'object', additionalProperties: false, properties, required } })

const COOKIE = 'trill'
const token = (req: FastifyRequest) => req.headers.cookie?.match(/(?:^|;\s*)trill=([0-9a-f]{64})/)?.[1]
const setCookie = (reply: FastifyReply, value: string, age = 30 * 86_400) =>
  reply.header('set-cookie', `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`)
const zoneOf = (req: FastifyRequest) => {
  const zone = String((req.query as { zone?: string }).zone ?? 'UTC')
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); return zone } catch { return 'UTC' }
}

export async function buildApp({ store, data, dist, check = false }: { store: Store; data: string; dist: string; check?: boolean }) {
  // Only warnings are logged, and never addresses, because practice links contain a child's code.
  const app = Fastify({ logger: { level: 'warn' }, bodyLimit: 512 * 1024 })

  // This must come before the routes, or they keep Fastify's own handler, which shows the full message.
  app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
    const status = err.statusCode ?? 502
    if (status >= 500) app.log.error(err)
    return reply.code(status).send({ error: status >= 500 ? 'Something went wrong.' : err.message })
  })

  // Anyone can use Trill, so these limits protect the Deepgram credit and the Box account.
  const mayListen = limiter(120, HOUR), mayListenAtAll = limiter(3000, 24 * HOUR)
  const mayStart = limiter(200, HOUR), mayCreate = limiter(100, HOUR)
  const mayGuess = limiter(10, HOUR / 6), mayGuessAtAll = limiter(300, HOUR / 6)
  const mayFile = limiter(20, HOUR), mayFileAtAll = limiter(60, HOUR)
  const speech = await openSpeech(data, limiter(300, HOUR))

  app.addHook('onSend', async (req, reply) => {
    reply.headers({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'microphone=(self)' })
    if (req.url.startsWith('/api/') && !reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store')
  })
  app.addContentTypeParser(/^audio\//, { parseAs: 'buffer' }, (_req, clip, done) => done(null, clip))
  const audio = (req: FastifyRequest) => (Buffer.isBuffer(req.body) && req.body.length ? { clip: req.body, type: req.headers['content-type']! } : undefined)

  app.get('/api/health', async () => ({ ok: true, deepgram: !!await gateway('deepgram'), box: !!await gateway('box') }))

  // Starting, and signing in

  const signedIn = (req: FastifyRequest) => { const t = token(req); return t ? store.whose(t) : undefined }

  /** Starts practice with a nickname. The child joins the practice on this device, or a new temporary one. */
  app.post<{ Body: { name: string } }>('/api/start', { schema: body({ name: text(24) }, ['name']) }, async (req, reply) => {
    const name = req.body.name.trim()
    let practice = signedIn(req)?.id
    const known = practice && store.childNamed(practice, name)
    if (known) return { code: known }
    if (!mayStart()) return reply.code(429).send({ error: 'Please try again later.' })
    if (!practice) setCookie(reply, store.login(practice = store.startPractice()))
    if (store.childCount(practice) >= FULL) return reply.code(409).send({ error: 'This practice is full.' })
    return { code: store.addChild(practice, name, MIX, 'at the start') }
  })

  const account = body({ name: text(60), passcode: { type: 'string', minLength: 1, maxLength: 200 } }, ['name', 'passcode'])
  type Account = { Body: { name: string; passcode: string } }
  /** Creates a practice. If this device already has a temporary one, that one is kept instead. */
  app.post<Account>('/api/practices', { schema: account }, async (req, reply) => {
    const name = req.body.name.trim(), { passcode } = req.body
    if (passcode.length < PASSCODE) return reply.code(400).send({ error: 'The passcode is too short.' })
    if (!mayCreate()) return reply.code(429).send({ error: 'Please try again later.' })
    if (store.practiceNamed(name)) return reply.code(409).send({ error: 'Another practice has this name.' })
    const now = signedIn(req)
    if (now?.temporary) store.savePractice(now.id, name, passcode)
    else setCookie(reply, store.login(store.addPractice(name, passcode)))
    return { ok: true }
  })
  app.post<Account>('/api/login', { schema: account }, async (req, reply) => {
    const name = req.body.name.trim()
    if (!mayGuess(name.toLowerCase()) || !mayGuessAtAll()) return reply.code(429).send({ error: 'Too many tries.' })
    const id = store.findPractice(name, req.body.passcode)
    if (!id) return reply.code(401).send({ error: 'Wrong name or passcode.' })
    setCookie(reply, store.login(id))
    return { ok: true }
  })
  app.post('/api/logout', async (req, reply) => {
    const t = token(req)
    if (t) store.logout(t)
    setCookie(reply, '', 0)
    return { ok: true }
  })

  // The therapist

  type Code = { Params: { code: string } }
  const denied = (reply: FastifyReply) => reply.code(401).send({ error: 'Please sign in.' })
  const missing = (reply: FastifyReply) => reply.code(404).send({ error: 'Not found.' })

  app.get('/api/practice', async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    if (!p.temporary) store.setZone(p.id, zoneOf(req))
    return store.practice(p, zoneOf(req))
  })
  app.post<{ Body: { name: string; sound: string; position: Position } }>('/api/children',
    { schema: body({ name: text(24), sound, position }, ['name', 'sound', 'position']) }, async (req, reply) => {
      const p = signedIn(req)
      if (!p) return denied(reply)
      const name = req.body.name.trim()
      if (store.childCount(p.id) >= FULL || store.childNamed(p.id, name)) return reply.code(409).send({ error: 'This child cannot be added.' })
      return { code: store.addChild(p.id, name, req.body.sound, req.body.position) }
    })
  app.patch<Code & { Body: Change }>('/api/children/:code',
    { schema: body({ sound: { enum: [...soundNames, MIX] }, position, note: { type: 'string', maxLength: 600 }, words: { type: 'array', maxItems: LIMIT, items: word } }) }, async (req, reply) => {
      const p = signedIn(req)
      if (!p) return denied(reply)
      return store.change(p.id, req.params.code, req.body) ? { ok: true } : missing(reply)
    })
  app.delete<Code>('/api/children/:code', async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    return await store.removeChild(p.id, req.params.code) ? { ok: true } : missing(reply)
  })
  app.post<Code>('/api/children/:code/report', async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    // The folder in Box carries the practice's name, so the practice has to be saved first.
    if (p.temporary) return reply.code(409).send({ error: 'Save this practice first.' })
    if (!mayFile(p.id) || !mayFileAtAll()) return reply.code(429).send({ error: 'Please try again later.' })
    const filedAt = await fileReport(store, p, req.params.code, zoneOf(req))
    return filedAt ? { filedAt } : missing(reply)
  })
  /** The filed copy, read back from Box. */
  app.get<Code>('/api/children/:code/report', async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    const pdf = await readReport(store, p, req.params.code, zoneOf(req))
    return pdf ? reply.type('application/pdf').header('content-disposition', 'inline; filename="report.pdf"').send(pdf) : missing(reply)
  })
  app.post<{ Params: { id: string }; Body: { heard: boolean } }>('/api/tries/:id', { schema: body({ heard: { type: 'boolean' } }, ['heard']) }, async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    return store.review(p.id, req.params.id, req.body.heard) ? { ok: true } : missing(reply)
  })
  app.get<{ Params: { id: string } }>('/api/tries/:id/clip', async (req, reply) => {
    const p = signedIn(req)
    if (!p) return denied(reply)
    const name = store.clip(p, req.params.id)
    return name ? reply.header('cache-control', 'no-store').sendFile(name, store.clips, { cacheControl: false }) : missing(reply)
  })

  // The child and the parent, who have a link and no account

  app.get<Code>('/api/session/:code', async (req, reply) => store.session(req.params.code, zoneOf(req), signedIn(req)?.id) ?? missing(reply))
  app.get<Code>('/api/parent/:code', async (req, reply) => store.parent(req.params.code, zoneOf(req)) ?? missing(reply))

  app.post<Code & { Querystring: { word?: string; run?: string } }>('/api/session/:code/try', async (req, reply) => {
    const { code } = req.params, { run } = req.query
    const word = store.session(code, 'UTC')?.words.find((w) => w.word === req.query.word), sent = audio(req)
    if (!word) return missing(reply)
    if (!sent || !run || !/^[\w-]{8,40}$/.test(run)) return reply.code(400).send({ error: 'The recording was empty.' })
    if (!mayListen(code) || !mayListenAtAll()) return reply.code(429).send({ error: 'Please take a break and try again later.' })
    const heard = await listen(sent.clip, sent.type)
    const result = label(heard, word.word, word.pair)
    await store.addTry(code, {
      run, word, label: result, ...sent,
      heard: result === 'slip' ? word.pair : result === 'other' ? clean(heard.transcript).join(' ').slice(0, 30) : null,
    })
    return { label: result }
  })

  const sendSpeech = async (reply: FastifyReply, line: string) => {
    const sound = await speech(line)
    if (!sound) return reply.code(429).send({ error: 'Please try again later.' })
    return reply.header('cache-control', 'private, max-age=86400').type('audio/mpeg').send(sound)
  }
  /** Reads a line of a session aloud. Only Trill's own lines can be asked for. */
  app.get<Code & { Querystring: { line?: string; word?: string; last?: string; stars?: string } }>('/api/session/:code/say', async (req, reply) => {
    const { query } = req, session = store.session(req.params.code, 'UTC'), line = lines.find((l) => l === query.line)
    if (!session || !line) return missing(reply)
    const word = session.words.find((w) => w.word === query.word), words = session.words.length, stars = Number(query.stars ?? 0)
    if ((needsWord(line) && !word) || !Number.isInteger(stars) || stars < 0 || stars > words) return missing(reply)
    return sendSpeech(reply, lineFor(line, { word, last: query.last === '1', words, stars }))
  })
  app.get('/api/name', (_req, reply) => sendSpeech(reply, NICKNAME))
  app.get<{ Params: { word: string } }>('/api/word/:word', async (req, reply) =>
    knownWords.has(req.params.word) ? sendSpeech(reply, `${req.params.word}.`) : missing(reply))

  /** The voice check, for adults only. It is off unless TRILL_CHECK is set, because each clip costs two Deepgram requests. */
  if (check) app.post<{ Querystring: { card?: string; said?: string } }>('/api/check', async (req, reply) => {
    const { card, said } = req.query
    const pair = checkPairs.find((p) => p.word === card), sent = audio(req)
    if (!pair || (said !== pair.word && said !== pair.pair)) return reply.code(400).send({ error: 'Unknown word.' })
    if (!sent) return reply.code(400).send({ error: 'The recording was empty.' })
    const [none, both] = await Promise.all([[], [pair.word, pair.pair]].map(async (terms) => {
      const heard = await listen(sent.clip, sent.type, terms)
      return { ...heard, label: label(heard, pair.word, pair.pair) }
    }))
    const want = said === pair.word ? 'correct' : 'slip'
    // Only the words and scores are written down. The clip is never saved.
    await appendFile(join(data, 'check.jsonl'), JSON.stringify({ at: new Date().toISOString(), card, said, want, type: sent.type, bytes: sent.clip.length, none, both }) + '\n')
    return { want, none, both }
  })

  const index = await readFile(join(dist, 'index.html'), 'utf8').catch(() => '<!--head--><!--/head-->')
  const originOf = (req: FastifyRequest) => {
    const host = /^[\w.-]+(:\d+)?$/.test(req.headers.host ?? '') ? req.headers.host! : 'localhost'
    return `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`
  }
  const page = (req: FastifyRequest, reply: FastifyReply) => {
    const { html, status, listed } = fillHead(index, req.url.split('?')[0], originOf(req))
    if (!listed) reply.header('x-robots-tag', 'noindex, nofollow')
    return reply.code(status).type('text/html; charset=utf-8').header('cache-control', 'no-cache').send(html)
  }
  app.get('/', page)
  // The addresses that Trill used before it had one door for each person.
  app.get('/app', (_req, reply) => reply.redirect('/', 301))
  app.get('/app/practice/try', (_req, reply) => reply.redirect('/app/start', 301))
  app.get('/index.html', (_req, reply) => reply.redirect('/', 301))
  app.get('/robots.txt', (req, reply) => reply.type('text/plain; charset=utf-8').send(robots(originOf(req))))
  app.get('/sitemap.xml', (req, reply) => reply.type('application/xml; charset=utf-8').send(sitemap(originOf(req))))

  await app.register(serveStatic, {
    root: dist, index: false,
    setHeaders: (res, path) => {
      if (/[\\/]assets[\\/]/.test(path)) res.header('cache-control', 'public, max-age=31536000, immutable')
    },
  })
  app.setNotFoundHandler((req, reply) => {
    const isPage = req.method === 'GET' && !req.url.startsWith('/api/') && !/\.\w+$/.test(req.url.split('?')[0])
    return isPage ? page(req, reply) : missing(reply)
  })
  return app
}
