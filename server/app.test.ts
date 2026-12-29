import assert from 'node:assert/strict'
import { mkdtemp, readdir, utimes } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after, afterEach, before, beforeEach, mock, test } from 'node:test'
import type { PracticeRecord } from '../src/practice/words.ts'
import { buildApp } from './app.ts'
import { openStore, type Store } from './db.ts'
import { fileEveryReport } from './filing.ts'

let optedOut = true, says = 'key', status = 200, calls = 0
const deepgram = createServer((req, res) => {
  if (!req.url!.includes('mip_opt_out=true')) optedOut = false
  calls++
  req.resume().on('end', () => {
    res.writeHead(status, { 'content-type': 'application/json' })
    res.end(req.url!.startsWith('/v2/speak') ? 'mp3' : JSON.stringify({ results: { channels: [{ alternatives: [{ transcript: says, confidence: 0.9 }] }] } }))
  })
})
/** A stand-in for Box that keeps names and contents, and refuses a name that is taken. */
const box = new Map<string, { name: string; parent: string; body: string }>()
let boxAway = 0
const boxServer = createServer((req, res) => {
  const parts: Buffer[] = []
  req.on('data', (d) => parts.push(d)).on('end', () => {
    const body = Buffer.concat(parts).toString('latin1'), send = (code: number, out: object) => { res.writeHead(code); res.end(JSON.stringify(out)) }
    if (boxAway) return boxAway--, send(500, { error: 'gateway error: :oauth_unreachable' })
    const [, version] = req.url!.match(/^\/upload\/files\/(\d+)\/content$/) ?? [], [, wanted] = req.url!.match(/^\/2\.0\/files\/(\d+)\/content$/) ?? []
    if (wanted) return box.has(wanted) ? res.end(Buffer.from(box.get(wanted)!.body, 'latin1')) : send(404, {})
    if (version) return box.has(version) ? (box.get(version)!.body = body, send(201, { entries: [{ id: version }] })) : send(404, {})
    const { name, parent } = JSON.parse(Buffer.from(body, 'latin1').toString('utf8').match(/\{"name".*\}/)![0])
    const same = [...box].find(([, f]) => f.name === name && f.parent === parent.id)
    if (same) return send(409, { context_info: { conflicts: req.url === '/2.0/folders' ? [{ id: same[0] }] : { id: same[0] } } })
    const id = String(box.size + 100)
    box.set(id, { name, parent: parent.id, body })
    send(201, { id, entries: [{ id }] })
  })
})
const names = () => [...box.values()].map((f) => f.name)

let store: Store, app: Awaited<ReturnType<typeof buildApp>>, data: string

before(async () => {
  await new Promise<void>((r) => deepgram.listen(0, r))
  process.env.TRILL_DEEPGRAM_URL = `http://localhost:${(deepgram.address() as { port: number }).port}`
  await new Promise<void>((r) => boxServer.listen(0, r))
  process.env.TRILL_BOX_URL = `http://localhost:${(boxServer.address() as { port: number }).port}`
})
after(() => { deepgram.close(); boxServer.close() })
beforeEach(async () => {
  box.clear()
  data = await mkdtemp(join(tmpdir(), 'trill-'))
  store = openStore(data)
  app = await buildApp({ store, data, dist: join(import.meta.dirname, '..', 'public') })
})
afterEach(async () => { mock.timers.reset(); await app.close(); store.close() })

const cookieOf = (r: { headers: Record<string, unknown> }) => String(r.headers['set-cookie']).split(';')[0]
const post = (url: string, payload: object, cookie?: string) => app.inject({ method: 'POST', url, headers: cookie ? { cookie } : {}, payload })
/** Starts as a child on a new device, or on a device that already has a cookie. */
const start = async (name = 'Sam', cookie?: string) => {
  const r = await post('/api/start', { name }, cookie)
  return { cookie: cookie ?? cookieOf(r), code: r.json().code as string, reply: r }
}
const secret = 'a long passcode'
const create = async (name: string, cookie?: string) => { const r = await post('/api/practices', { name, passcode: secret }, cookie); return { reply: r, cookie: cookie ?? cookieOf(r) } }
const add = (cookie: string, name: string) => post('/api/children', { name, sound: 'k', position: 'at the start' }, cookie)
const practice = async (cookie: string) => (await app.inject({ url: '/api/practice?zone=Africa/Lagos', headers: { cookie } })).json() as PracticeRecord
const attempt = (code: string, word = 'key', run = 'run-12345') => app.inject({
  method: 'POST', url: `/api/session/${code}/try?word=${word}&run=${run}`, headers: { 'content-type': 'audio/webm;codecs=opus' }, payload: Buffer.from('sound') })
const clips = () => readdir(store.clips)

test('nothing exists until a child types a nickname', async () => {
  assert.equal((await app.inject('/api/practice')).statusCode, 401)
  for (const name of ['', '   ', 'x'.repeat(25)]) assert.equal((await post('/api/start', { name })).statusCode, 400)
  assert.equal((await post('/api/start', {})).statusCode, 400)
  const { cookie, code } = await start(' Sam ')
  const p = await practice(cookie)
  assert.deepEqual([p.temporary, p.children.map((c) => [c.name, c.lastDays, c.flags.length])], [true, [['Sam', null, 0]]])
  const again = await start('sam', cookie)
  assert.equal(again.code, code, 'the same nickname on the same device goes on with the same scores')
  assert.notEqual((await start('Ife', cookie)).code, code)
  assert.equal((await practice(cookie)).children.length, 2)
  const other = await start('Sam')
  assert.notEqual(other.code, code)
  assert.equal((await practice(other.cookie)).children.length, 1, 'another device never sees these children')
  const session = async (c?: string) => (await app.inject({ url: `/api/session/${code}`, headers: c ? { cookie: c } : {} })).json()
  assert.deepEqual([(await session(cookie)).board, (await session(other.cookie)).board, (await session()).board, (await session()).words.length], [true, false, false, 10])
})

test('a therapist starts with an empty board, and a saved practice keeps what was already said', async () => {
  const mine = await create('Lakeside')
  assert.deepEqual(await practice(mine.cookie), { name: 'Lakeside', temporary: false, children: [] })
  assert.equal((await create('LAKESIDE')).reply.statusCode, 409, 'two practices cannot share a name')
  assert.equal((await post('/api/practices', { name: 'Short', passcode: '1234567' })).statusCode, 400)

  const { cookie, code } = await start()
  says = 'tea'; await attempt(code)
  assert.equal((await post(`/api/children/${code}/report`, {}, cookie)).statusCode, 409, 'a report needs the name of a practice')
  assert.equal((await create('Harbour', cookie)).reply.statusCode, 200)
  const login = (name: string, passcode = secret) => post('/api/login', { name, passcode })
  assert.equal((await login('Harbour', 'wrong')).statusCode, 401)
  assert.equal((await login('Nobody')).statusCode, 401)
  const p = await practice(cookieOf(await login('harbour')))
  assert.deepEqual([p.name, p.temporary, p.children[0].name, p.children[0].flags.length], ['Harbour', false, 'Sam', 1])
  for (let i = 0; i < 10; i++) await login('Harbour', 'wrong')
  assert.equal((await login('Harbour')).statusCode, 429, 'guessing a passcode is slowed down')
  assert.equal((await login('Lakeside')).statusCode, 200, 'and it does not lock out anyone else')
})

test('a slip is kept for its own therapist only, then deleted once heard', async () => {
  const a = await start(), b = await start()
  says = 'Key.'
  assert.equal((await attempt(a.code)).json().label, 'correct')
  assert.equal((await clips()).length, 0)
  says = 'T.'
  assert.equal((await attempt(a.code, 'key', 'run-67890')).json().label, 'slip')
  const [flag] = (await practice(a.cookie)).children[0].flags
  assert.deepEqual([flag.target, flag.heard, flag.clip], ['key', 'tea', true])
  const play = (cookie?: string) => app.inject({ url: `/api/tries/${flag.id}/clip`, headers: cookie ? { cookie } : {} })
  assert.equal((await play()).statusCode, 401)
  assert.equal((await play(b.cookie)).statusCode, 404)
  const mine = await play(a.cookie)
  assert.deepEqual([mine.statusCode, mine.body, mine.headers['content-type'], mine.headers['cache-control']], [200, 'sound', 'audio/webm', 'no-store'])
  assert.equal((await practice(b.cookie)).children[0].flags.length, 0)

  const review = (heard: boolean, cookie = a.cookie) => app.inject({ method: 'POST', url: `/api/tries/${flag.id}`, headers: { cookie }, payload: { heard } })
  assert.equal((await review(true, b.cookie)).statusCode, 404)
  assert.equal((await review(true)).statusCode, 200)
  assert.equal((await play(a.cookie)).statusCode, 404)
  assert.equal((await review(false)).statusCode, 200)
  assert.equal((await play(a.cookie)).statusCode, 200)
  await review(true)
  for (const f of await clips()) await utimes(join(store.clips, f), 0, 0)
  await store.sweep()
  assert.equal((await clips()).length, 1, 'the clip can still be brought back for a minute')
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 61_000 })
  await store.sweep()
  assert.equal((await clips()).length, 0)
  assert.equal((await review(false)).statusCode, 404)
  mock.timers.reset()
})

test('a temporary practice is deleted a day after its last use, with its recordings', async () => {
  const { cookie, code } = await start()
  says = 'T'
  await attempt(code)
  const [flag] = (await practice(cookie)).children[0].flags
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 86_401_000 })
  assert.equal((await practice(cookie)).children[0].flags.length, 0)
  assert.equal((await app.inject({ url: `/api/tries/${flag.id}/clip`, headers: { cookie } })).statusCode, 404)
  await store.sweep()
  assert.equal((await clips()).length, 0)
  assert.equal((await practice(cookie)).children.length, 1, 'it was opened a moment ago')
  mock.timers.tick(86_401_000)
  await store.sweep()
  assert.equal((await app.inject({ url: '/api/practice', headers: { cookie } })).statusCode, 401)
  assert.equal((await app.inject(`/api/session/${code}`)).statusCode, 404)
  mock.timers.reset()
})

test('a saved practice keeps clips for 30 days, and removing a child deletes them at once', async () => {
  let { cookie } = await create('Riverside')
  const login = () => post('/api/login', { name: 'Riverside', passcode: secret })
  const { code } = (await add(cookie, 'Bea')).json()
  assert.equal((await add(cookie, 'bea')).statusCode, 409)
  await attempt(code)
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 29 * 86_400_000 })
  await store.sweep()
  assert.equal((await practice(cookieOf(await login()))).children[0].flags.length, 1)
  mock.timers.tick(2 * 86_400_000)
  await store.sweep()
  assert.equal((await clips()).length, 0)
  mock.timers.reset()

  cookie = cookieOf(await login())
  const patch = (payload: object) => app.inject({ method: 'PATCH', url: `/api/children/${code}`, headers: { cookie }, payload })
  assert.equal((await patch({ words: [{ word: 'kid', pair: 'tid', sound: 'k' }] })).statusCode, 200)
  assert.equal((await patch({ words: [{ word: 'kid', pair: 'tid', sound: 'k', art: '../x' }] })).statusCode, 400)
  assert.deepEqual((await app.inject(`/api/session/${code}`)).json().words.map((w: { word: string }) => w.word), ['kid'])
  await attempt(code, 'kid')
  assert.equal((await clips()).length, 1)
  const gone = await app.inject({ method: 'DELETE', url: `/api/children/${code}`, headers: { cookie } })
  assert.equal(gone.statusCode, 200)
  assert.equal((await clips()).length, 0, 'removing a child deletes the recordings at once')
  assert.equal((await app.inject(`/api/session/${code}`)).statusCode, 404)
})

test('two tries at one word count once, and a parent never sees recordings or notes', async () => {
  const { cookie, code } = await start()
  await app.inject({ method: 'PATCH', url: `/api/children/${code}`, headers: { cookie }, payload: { note: 'Private.' } })
  says = 'tea'; await attempt(code)
  says = 'key'; await attempt(code)
  const { child } = (await app.inject(`/api/parent/${code}`)).json()
  assert.deepEqual([child.week[6].clear, child.week[6].said, child.flags, child.note], [1, 1, [], ''])
})

test('speech is made once, and only for messages that Trill knows', async () => {
  const { code } = await start()
  const say = (q: string) => app.inject(`/api/session/${code}/say?${q}`)
  const from = calls
  assert.equal((await say('line=slip&word=key')).body, 'mp3')
  assert.equal((await say('line=slip&word=key')).statusCode, 200)
  assert.equal(calls, from + 1)
  for (const q of ['line=slip&word=anything', 'line=slip', 'line=anything', 'line=done&stars=11', 'line=done&stars=1.5']) assert.equal((await say(q)).statusCode, 404, q)
  assert.equal((await say('line=done&stars=10')).statusCode, 200)
  assert.equal((await app.inject('/api/word/ring')).statusCode, 200)
  assert.equal((await app.inject('/api/word/anything')).statusCode, 404)
  const made = calls
  await Promise.all([say('line=hello'), say('line=hello')])
  assert.equal(calls, made + 1, 'two people who ask at once share one line')
})

test('a failure at Deepgram is retried once, saves nothing and hides the detail', async () => {
  const { cookie, code } = await start()
  status = 502
  const from = calls, kept = (await clips()).length
  const r = await attempt(code)
  status = 200
  assert.deepEqual([r.statusCode, r.json()], [502, { error: 'Something went wrong.' }])
  assert.equal(calls, from + 2)
  assert.equal((await practice(cookie)).children[0].lastDays, null)
  assert.equal((await clips()).length, kept)
})

const file = (cookie: string, code: string) => app.inject({ method: 'POST', url: `/api/children/${code}/report`, headers: { cookie } })

test('a report shows what a child really said, and belongs to its own practice', async () => {
  const a = await create('Songbird'), b = await create('Meadow')
  const { code } = (await add(a.cookie, 'Tola')).json()
  assert.equal((await file(a.cookie, code)).statusCode, 404, 'there is no report before the first session')
  says = 'key'; await attempt(code)
  assert.equal((await file(b.cookie, code)).statusCode, 404)
  assert.equal((await file(a.cookie, code)).statusCode, 200)
  assert.equal((await file(a.cookie, code)).statusCode, 200)
  assert.deepEqual([names().slice(0, 2), names()[2].startsWith('Tola, week ending '), names().length], [['Trill reports', 'Songbird'], true, 3])
  const copy = await app.inject({ url: `/api/children/${code}/report`, headers: { cookie: a.cookie } })
  assert.equal(copy.headers['content-type'], 'application/pdf')
  assert.ok(copy.body.includes('%PDF'))
  assert.equal((await app.inject({ url: `/api/children/${code}/report`, headers: { cookie: b.cookie } })).statusCode, 404)
})

test('the first version’s sample practices are removed, and real ones are kept', async () => {
  const old = await mkdtemp(join(tmpdir(), 'trill-old-'))
  const db = new DatabaseSync(join(old, 'trill.db'))
  db.exec(`
    CREATE TABLE practices (id TEXT PRIMARY KEY, name TEXT NOT NULL, demo INTEGER NOT NULL, passcode TEXT, seen INTEGER NOT NULL);
    CREATE TABLE children (code TEXT PRIMARY KEY, practice TEXT NOT NULL REFERENCES practices ON DELETE CASCADE, name TEXT NOT NULL, sound TEXT NOT NULL,
      position TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', lists TEXT NOT NULL DEFAULT '{}', guest INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE tries (id TEXT PRIMARY KEY, child TEXT NOT NULL REFERENCES children ON DELETE CASCADE, run TEXT NOT NULL, word TEXT NOT NULL,
      label TEXT NOT NULL, heard TEXT, at INTEGER NOT NULL, clip TEXT, sample INTEGER NOT NULL DEFAULT 0, reviewed INTEGER);
    INSERT INTO practices VALUES ('d', 'Songbird Speech Practice', 1, NULL, ${Date.now()}), ('r', 'Real', 0, 'aa:bb', ${Date.now()});
    INSERT INTO children (code, practice, name, sound, position) VALUES ('ada', 'd', 'Ada', 'k', 'at the start'), ('bea', 'r', 'Bea', 'k', 'at the start');
    INSERT INTO tries (id, child, run, word, label, at, sample) VALUES ('1', 'ada', 'x', 'key', 'correct', 1, 1), ('2', 'bea', 'x', 'key', 'correct', ${Date.now()}, 0);`)
  db.close()
  openStore(old).close()
  const now = openStore(old)
  assert.deepEqual(now.savedPractices().map((p) => p.name), ['Real'])
  assert.equal(now.session('ada', 'UTC'), undefined)
  assert.equal(now.parent('bea', 'UTC')?.child.lastDays, 0)
  now.close()
})

test('the weekly run files real practices, and never replaces another child’s report', async () => {
  const id = store.addPractice('Hill/Top', secret)
  const first = store.addChild(id, 'Ọlá', 'k', 'at the start')
  store.addChild(id, 'Not yet', 'k', 'at the start')
  says = 'key'; await attempt(first)
  boxAway = 1
  assert.deepEqual(await fileEveryReport(store), { filed: 1, failed: 0 }, 'one failure at the gateway is tried again')
  assert.deepEqual(await fileEveryReport(store), { filed: 1, failed: 0 })
  const report = names()[2]
  assert.deepEqual([names().length, names()[1], report.startsWith('Ọlá, week ending ')], [3, 'Hill Top', true])
  await store.removeChild(id, first)
  await attempt(store.addChild(id, 'Ọlá', 'k', 'at the start'))
  await fileEveryReport(store)
  assert.deepEqual([names()[2], names()[3]], [report, report.replace('.pdf', ' (2).pdf')])
})

test('every request to Deepgram opts out of training', () => assert.ok(calls > 0 && optedOut))

test('each page has its own details, and private pages stay out of search', async () => {
  const { fillHead } = await import('./pages.ts')
  const get = (path: string) => app.inject({ url: path, headers: { host: 'trill.example' } })
  assert.equal((await get('/nope')).statusCode, 404)
  assert.equal((await get('/privacy')).statusCode, 200)
  assert.equal((await get('/privacy')).headers['x-robots-tag'], undefined)
  assert.equal((await get('/app/parent/abc123')).headers['x-robots-tag'], 'noindex, nofollow')
  const { html } = fillHead('<!--head-->old<!--/head-->', '/app/parent/abc123', 'https://trill.example')
  assert.ok(!html.includes('abc123') && !html.includes('old') && html.includes('Weekly summary | Trill'))
  assert.equal((await get('/app/practice/try')).headers.location, '/app/start')
  const map = (await get('/sitemap.xml')).body
  for (const [, url] of map.matchAll(/<loc>(.*?)<\/loc>/g)) {
    const page = await get(new URL(url).pathname)
    assert.deepEqual([page.statusCode, page.headers['x-robots-tag']], [200, undefined], url)
  }
  assert.ok((await get('/robots.txt')).body.includes('Sitemap: https://trill.example/sitemap.xml'))
  assert.ok(!(await app.inject({ url: '/robots.txt', headers: { host: 'a"b' } })).body.includes('a"b'))
})
