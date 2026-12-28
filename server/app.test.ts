import assert from 'node:assert/strict'
import { mkdtemp, readdir, utimes } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, mock, test } from 'node:test'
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
  data = await mkdtemp(join(tmpdir(), 'trill-'))
  store = openStore(data)
  app = await buildApp({ store, data, dist: join(import.meta.dirname, '..', 'public') })
})
after(async () => { await app.close(); store.close(); deepgram.close(); boxServer.close() })

const cookieOf = (r: { headers: Record<string, unknown> }) => String(r.headers['set-cookie']).split(';')[0]
const demo = async () => { const r = await app.inject({ method: 'POST', url: '/api/demo' }); return { cookie: cookieOf(r), guest: r.json().guest as string } }
const practice = async (cookie: string) => (await app.inject({ url: '/api/practice?zone=Africa/Lagos', headers: { cookie } })).json() as PracticeRecord
const attempt = (code: string, word = 'key', run = 'run-12345') => app.inject({
  method: 'POST', url: `/api/session/${code}/try?word=${word}&run=${run}`, headers: { 'content-type': 'audio/webm;codecs=opus' }, payload: Buffer.from('sound') })
const clips = () => readdir(store.clips)

test('the sample practice has the week that the board expects', async () => {
  const { cookie } = await demo()
  const p = await practice(cookie)
  assert.deepEqual(p.children.map((c) => c.name), ['Ada', 'Tobi', 'Mia', 'Guest'])
  const [ada, tobi, mia, guest] = p.children
  assert.deepEqual(ada.week.map((d) => d.clear), [6, 0, 7, 8, 0, 8, 9])
  assert.deepEqual(ada.week.map((d) => d.said), [10, 0, 10, 10, 0, 10, 10])
  assert.deepEqual(ada.flags.map((f) => [f.target, f.heard, f.clip]), [['key', 'tea', false], ['car', 'tar', false], ['cap', null, false]])
  assert.deepEqual([ada.lastDays, tobi.lastDays, mia.lastDays, guest.lastDays], [0, 1, 6, null])
  assert.equal((await app.inject(`/api/session/${ada.code}`)).json().days, 1)
  assert.equal((await app.inject(`/api/session/${tobi.code}`)).json().days, 2)
})

test('a slip is kept for its own therapist only, then deleted once heard', async () => {
  const a = await demo(), b = await demo()
  says = 'Key.'
  assert.equal((await attempt(a.guest)).json().label, 'correct')
  assert.equal((await clips()).length, 0)
  says = 'T.'
  assert.equal((await attempt(a.guest, 'key', 'run-67890')).json().label, 'slip')
  const [flag] = (await practice(a.cookie)).children[3].flags
  assert.deepEqual([flag.target, flag.heard, flag.clip], ['key', 'tea', true])
  const play = (cookie?: string) => app.inject({ url: `/api/tries/${flag.id}/clip`, headers: cookie ? { cookie } : {} })
  assert.equal((await play()).statusCode, 401)
  assert.equal((await play(b.cookie)).statusCode, 404)
  const mine = await play(a.cookie)
  assert.deepEqual([mine.statusCode, mine.body, mine.headers['content-type'], mine.headers['cache-control']], [200, 'sound', 'audio/webm', 'no-store'])
  assert.equal((await practice(b.cookie)).children[3].flags.length, 0)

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

test('demo clips stop being served after an hour, even before a sweep, and are then deleted', async () => {
  const { cookie, guest } = await demo()
  says = 'T'
  await attempt(guest)
  const [flag] = (await practice(cookie)).children[3].flags
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 3_601_000 })
  assert.equal((await practice(cookie)).children[3].flags.length, 0)
  assert.equal((await app.inject({ url: `/api/tries/${flag.id}/clip`, headers: { cookie } })).statusCode, 404)
  await store.sweep()
  assert.equal((await clips()).length, 0)
  mock.timers.reset()
})

test('a real practice keeps clips for 30 days and signs in with its passcode', async () => {
  store.addPractice('Riverside', 'a long passcode')
  const login = (passcode: string) => app.inject({ method: 'POST', url: '/api/login', payload: { passcode } })
  assert.equal((await login('wrong')).statusCode, 401)
  let cookie = cookieOf(await login('a long passcode'))
  const add = (name: string) => app.inject({ method: 'POST', url: '/api/children', headers: { cookie }, payload: { name, sound: 'k', position: 'at the start' } })
  const { code } = (await add('Bea')).json()
  assert.equal((await add('bea')).statusCode, 409)
  await attempt(code)
  mock.timers.enable({ apis: ['Date'], now: Date.now() + 29 * 86_400_000 })
  await store.sweep()
  assert.equal((await practice(cookieOf(await login('a long passcode')))).children[0].flags.length, 1)
  mock.timers.tick(2 * 86_400_000)
  await store.sweep()
  assert.equal((await clips()).length, 0)
  mock.timers.reset()

  cookie = cookieOf(await login('a long passcode'))
  const patch = (payload: object) => app.inject({ method: 'PATCH', url: `/api/children/${code}`, headers: { cookie }, payload })
  assert.equal((await patch({ words: [{ word: 'kid', pair: 'tid', sound: 'k' }] })).statusCode, 200)
  assert.equal((await patch({ words: [{ word: 'kid', pair: 'tid', sound: 'k', art: '../x' }] })).statusCode, 400)
  assert.deepEqual((await app.inject(`/api/session/${code}`)).json().words.map((w: { word: string }) => w.word), ['kid'])
  const visit = await app.inject({ method: 'POST', url: '/api/demo?visit=session', headers: { cookie } })
  assert.equal(visit.headers['set-cookie'], undefined, 'trying a session does not sign a therapist out')
  await attempt(code, 'kid')
  assert.equal((await clips()).length, 1)
  const gone = await app.inject({ method: 'DELETE', url: `/api/children/${code}`, headers: { cookie } })
  assert.equal(gone.statusCode, 200)
  assert.equal((await clips()).length, 0, 'removing a child deletes the recordings at once')
  assert.equal((await app.inject(`/api/session/${code}`)).statusCode, 404)
})

test('two tries at one word count once, and a parent never sees recordings or notes', async () => {
  const { cookie, guest } = await demo()
  await app.inject({ method: 'PATCH', url: `/api/children/${guest}`, headers: { cookie }, payload: { note: 'Private.' } })
  says = 'tea'; await attempt(guest)
  says = 'key'; await attempt(guest)
  const { child } = (await app.inject(`/api/parent/${guest}`)).json()
  assert.deepEqual([child.week[6].clear, child.week[6].said, child.flags, child.note], [1, 1, [], ''])
})

test('speech is made once, and only for messages that Trill knows', async () => {
  const { guest } = await demo()
  const say = (q: string) => app.inject(`/api/session/${guest}/say?${q}`)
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
  const { cookie, guest } = await demo()
  status = 502
  const from = calls, kept = (await clips()).length
  const r = await attempt(guest)
  status = 200
  assert.deepEqual([r.statusCode, r.json()], [502, { error: 'Something went wrong.' }])
  assert.equal(calls, from + 2)
  assert.equal((await practice(cookie)).children[3].lastDays, null)
  assert.equal((await clips()).length, kept)
})

const file = (cookie: string, code: string) => app.inject({ method: 'POST', url: `/api/children/${code}/report`, headers: { cookie } })

test('the demo files only its made-up children, always over the same file', async () => {
  box.clear()
  const a = await demo(), b = await demo()
  const [ada, , , guest] = (await practice(a.cookie)).children
  assert.equal((await file(a.cookie, ada.code)).statusCode, 200)
  assert.equal((await file(b.cookie, (await practice(b.cookie)).children[0].code)).statusCode, 200)
  assert.deepEqual(names(), ['Trill reports', 'Songbird Speech Practice (demo)', 'Ada, sample report.pdf'])
  says = 'key'; await attempt(guest.code)
  assert.equal((await file(a.cookie, guest.code)).statusCode, 404)
  assert.equal((await file(b.cookie, ada.code)).statusCode, 404, 'a report belongs to its own practice')
  const copy = await app.inject({ url: `/api/children/${ada.code}/report`, headers: { cookie: a.cookie } })
  assert.equal(copy.headers['content-type'], 'application/pdf')
  assert.ok(copy.body.includes('%PDF'))
})

test('the weekly run files real practices, and never replaces another child’s report', async () => {
  box.clear()
  store.addPractice('Hill/Top', 'another passcode')
  const id = store.findByPasscode('another passcode')!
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
  const map = (await get('/sitemap.xml')).body
  for (const [, url] of map.matchAll(/<loc>(.*?)<\/loc>/g)) {
    const page = await get(new URL(url).pathname)
    assert.deepEqual([page.statusCode, page.headers['x-robots-tag']], [200, undefined], url)
  }
  assert.ok((await get('/robots.txt')).body.includes('Sitemap: https://trill.example/sitemap.xml'))
  assert.ok(!(await app.inject({ url: '/robots.txt', headers: { host: 'a"b' } })).body.includes('a"b'))
})
