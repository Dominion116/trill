import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { readdir, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, wordsFor, type ChildRecord, type Day, type Flag, type Label, type Position, type PracticeRecord, type Session, type Word } from '../src/practice/words.ts'

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR
/** How long a flagged clip can be kept. */
const KEEP = { real: 30 * DAY, demo: HOUR }
/** A clip marked as heard can be brought back for this long, and is then deleted. */
const UNDO = MINUTE
const LOGIN = 30 * DAY, DEMO_LIFE = DAY

type Practice = { id: string; name: string; demo: number; passcode: string | null }
type ChildRow = { code: string; practice: string; name: string; sound: string; position: Position; note: string; lists: string; guest: number }
export type Change = Partial<{ sound: string; position: Position; note: string; words: Word[] }>
export type Attempt = { run: string; word: Word; label: Label; heard: string | null; clip?: Buffer; type?: string }

const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const code = () => randomBytes(8).toString('hex')

export function openStore(dir: string) {
  const clips = join(dir, 'clips')
  mkdirSync(clips, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(dir, 'trill.db'))
  db.exec(`
    PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS practices (id TEXT PRIMARY KEY, name TEXT NOT NULL, demo INTEGER NOT NULL, passcode TEXT, seen INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS logins (token TEXT PRIMARY KEY, practice TEXT NOT NULL REFERENCES practices ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS children (
      code TEXT PRIMARY KEY, practice TEXT NOT NULL REFERENCES practices ON DELETE CASCADE, name TEXT NOT NULL, sound TEXT NOT NULL,
      position TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', lists TEXT NOT NULL DEFAULT '{}', guest INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS tries (
      id TEXT PRIMARY KEY, child TEXT NOT NULL REFERENCES children ON DELETE CASCADE, run TEXT NOT NULL, word TEXT NOT NULL,
      label TEXT NOT NULL, heard TEXT, at INTEGER NOT NULL, clip TEXT, sample INTEGER NOT NULL DEFAULT 0, reviewed INTEGER);
    CREATE INDEX IF NOT EXISTS tries_child ON tries (child, at);
    CREATE TABLE IF NOT EXISTS filed (owner TEXT NOT NULL, week TEXT NOT NULL, file TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, week));
    CREATE INDEX IF NOT EXISTS children_practice ON children (practice);
  `)
  const one = <T>(sql: string, ...args: (string | number | null)[]) => db.prepare(sql).get(...args) as T | undefined
  const all = <T>(sql: string, ...args: (string | number | null)[]) => db.prepare(sql).all(...args) as T[]
  // Added after the first release, for the weekly reports.
  if (!db.prepare("SELECT 1 FROM pragma_table_info('practices') WHERE name = 'zone'").get()) db.exec("ALTER TABLE practices ADD COLUMN zone TEXT NOT NULL DEFAULT 'UTC'")
  const run = (sql: string, ...args: (string | number | null)[]) => Number(db.prepare(sql).run(...args).changes)
  const together = <T>(work: () => T): T => {
    db.exec('BEGIN')
    try { const out = work(); db.exec('COMMIT'); return out } catch (e) { db.exec('ROLLBACK'); throw e }
  }

  const addChild = (practice: string, name: string, sound: string, position: Position, guest = false) => {
    const id = code()
    run('INSERT INTO children (code, practice, name, sound, position, guest) VALUES (?, ?, ?, ?, ?, ?)', id, practice, name, sound, position, Number(guest))
    return id
  }

  /** The made-up week behind the sample practice, written as days ago and clear words out of ten. */
  function fill(practice: string) {
    const now = Date.now()
    const sample = [
      { name: 'Ada', sound: 'k', week: { 6: 6, 4: 7, 3: 8, 1: 8, 0: 9 }, flags: { 6: ['key', 'tea'], 4: ['car', 'tar'], 3: ['cap', null] } },
      { name: 'Tobi', sound: 'f', week: { 5: 8, 2: 8, 1: 9 }, flags: { 5: ['four', 'pour'], 2: ['foot', 'put'] } },
      { name: 'Mia', sound: 's', week: { 6: 6 }, flags: {} },
    ] as { name: string; sound: string; week: Record<number, number>; flags: Record<number, [string, string | null]> }[]
    const insert = db.prepare('INSERT INTO tries (id, child, run, word, label, heard, at, sample, reviewed) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)')
    for (const s of sample) {
      const child = addChild(practice, s.name, s.sound, 'at the start')
      const words = wordsFor({ sound: s.sound, position: 'at the start', lists: {} })
      for (const [ago, clear] of Object.entries(s.week)) {
        const [target, heard] = s.flags[+ago] ?? []
        const missed = new Set([...words.filter((w) => w.word === target), ...words.filter((w) => w.word !== target).reverse()].slice(0, words.length - clear))
        for (const w of words) {
          const flagged = w.word === target
          insert.run(randomUUID(), child, `sample-${ago}`, w.word, !missed.has(w) ? 'correct' : flagged && !heard ? 'unclear' : 'slip',
            !missed.has(w) ? null : flagged ? heard : w.pair, now - +ago * DAY, missed.has(w) && !flagged ? now : null)
        }
      }
    }
    addChild(practice, 'Guest', 'mix', 'at the start', true)
  }

  const dayName = (at: number, zone: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: zone }).format(at)
  /** The number of whole calendar days since 1970, in the viewer's time zone. */
  const dayNumber = (at: number, zone: string) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)) / DAY

  function flags(child: string, demo: boolean, zone: string): Flag[] {
    return all<{ id: string; word: string; heard: string | null; at: number; clip: string | null }>(
      `SELECT id, word, heard, at, clip FROM tries WHERE child = ? AND label != 'correct' AND reviewed IS NULL
       AND (sample = 1 OR (clip IS NOT NULL AND at > ?)) ORDER BY at`, child, Date.now() - (demo ? KEEP.demo : KEEP.real),
    ).map((t) => ({ id: t.id, day: dayName(t.at, zone), target: t.word, heard: t.heard, clip: !!t.clip }))
  }

  const lastFiled = (owner: string) => one<{ file: string; at: number }>('SELECT file, at FROM filed WHERE owner = ? ORDER BY at DESC LIMIT 1', owner)

  function record(row: ChildRow, demo: boolean, zone: string): ChildRecord {
    const now = Date.now(), today = dayNumber(now, zone)
    // A word counts once in each session, and it is clear if any try at it was.
    const said = all<{ clear: number; at: number }>(
      `SELECT MAX(label = 'correct') AS clear, MAX(at) AS at FROM tries WHERE child = ? AND at > ? GROUP BY run, word`, row.code, now - 8 * DAY)
    const week: Day[] = Array.from({ length: 7 }, (_, i) => {
      const n = today - 6 + i
      const that = said.filter((w) => dayNumber(w.at, zone) === n)
      return { day: dayName(n * DAY, 'UTC'), clear: that.filter((w) => w.clear).length, said: that.length }
    })
    const last = one<{ at: number | null }>('SELECT MAX(at) AS at FROM tries WHERE child = ?', row.code)?.at
    // In the demo, only the three made-up children can be filed, because a visitor can type any other name.
    const canFile = !!last && (!demo || !!one('SELECT 1 FROM tries WHERE child = ? AND sample = 1', row.code))
    return {
      code: row.code, name: row.name, sound: row.sound, position: row.position, note: row.note, lists: JSON.parse(row.lists), guest: !!row.guest,
      lastDays: last ? today - dayNumber(last, zone) : null, week, flags: flags(row.code, demo, zone),
      canFile, filedAt: canFile ? lastFiled(demo ? `demo:${row.name}` : row.code)?.at ?? null : null,
    }
  }

  const childRow = (id: string) => one<ChildRow & { demo: number }>('SELECT c.*, p.demo FROM children c JOIN practices p ON p.id = c.practice WHERE code = ?', id)
  const mine = (practice: string, id: string) => { const c = childRow(id); return c?.practice === practice ? c : undefined }

  async function sweep() {
    const now = Date.now()
    run('DELETE FROM logins WHERE expires < ?', now)
    run('DELETE FROM practices WHERE demo = 1 AND seen < ?', now - DEMO_LIFE)
    run(`UPDATE tries SET clip = NULL WHERE clip IS NOT NULL AND (reviewed < ? OR at < ? - (
      SELECT CASE p.demo WHEN 1 THEN ? ELSE ? END FROM children c JOIN practices p ON p.id = c.practice WHERE c.code = tries.child))`,
    now - UNDO, now, KEEP.demo, KEEP.real)
    // Any file that no try points to is deleted. New files get a minute, because they are written just before their row.
    const kept = new Set(all<{ clip: string }>('SELECT clip FROM tries WHERE clip IS NOT NULL').map((t) => t.clip))
    for (const name of await readdir(clips)) {
      if (kept.has(name)) continue
      const file = join(clips, name)
      const made = await stat(file).then((s) => s.mtimeMs, () => now)
      if (now - made > MINUTE) await unlink(file).catch(() => {})
    }
  }

  /** Deletes the clips of a child or a practice at once, instead of waiting for the next sweep. */
  const dropClips = async (where: 'child' | 'practice', id: string) => {
    const names = all<{ clip: string }>(`SELECT clip FROM tries JOIN children c ON c.code = child WHERE clip IS NOT NULL AND ${where === 'child' ? 'child' : 'c.practice'} = ?`, id)
    await Promise.all(names.map((n) => unlink(join(clips, n.clip)).catch(() => {})))
  }

  return {
    clips, sweep, close: () => db.close(),

    addPractice(name: string, passcode: string) {
      const salt = randomBytes(16)
      const saved = `${salt.toString('hex')}:${scryptSync(passcode, salt, 32).toString('hex')}`
      run('INSERT INTO practices (id, name, demo, passcode, seen) VALUES (?, ?, 0, ?, ?)', randomUUID(), name, saved, Date.now())
    },
    addDemo() {
      const id = randomUUID()
      together(() => {
        run(`INSERT INTO practices (id, name, demo, seen) VALUES (?, 'Songbird Speech Practice', 1, ?)`, id, Date.now())
        fill(id)
      })
      return id
    },
    async removeDemo(id: string) { await dropClips('practice', id); run('DELETE FROM practices WHERE id = ? AND demo = 1', id) },
    guestOf: (practice: string) => one<{ code: string }>('SELECT code FROM children WHERE practice = ? AND guest = 1', practice)?.code,

    findByPasscode(passcode: string) {
      return all<Practice>('SELECT * FROM practices WHERE passcode IS NOT NULL').find((p) => {
        const [salt, saved] = p.passcode!.split(':').map((x) => Buffer.from(x, 'hex'))
        return timingSafeEqual(scryptSync(passcode, salt, 32), saved)
      })?.id
    },
    login(practice: string) {
      const token = randomBytes(32).toString('hex')
      run('INSERT INTO logins VALUES (?, ?, ?)', hash(token), practice, Date.now() + LOGIN)
      return token
    },
    logout: (token: string) => run('DELETE FROM logins WHERE token = ?', hash(token)),
    whose(token: string) {
      const p = one<Practice>('SELECT p.* FROM logins l JOIN practices p ON p.id = l.practice WHERE token = ? AND expires > ?', hash(token), Date.now())
      if (p?.demo) run('UPDATE practices SET seen = ? WHERE id = ?', Date.now(), p.id)
      return p && { id: p.id, name: p.name, demo: !!p.demo }
    },

    practice(p: { id: string; name: string; demo: boolean }, zone: string): PracticeRecord {
      return { name: p.name, demo: p.demo, children: all<ChildRow>('SELECT * FROM children WHERE practice = ? ORDER BY rowid', p.id).map((c) => record(c, p.demo, zone)) }
    },
    addChild,
    childCount: (practice: string) => one<{ n: number }>('SELECT COUNT(*) AS n FROM children WHERE practice = ?', practice)!.n,
    nameTaken: (practice: string, name: string) => !!one('SELECT 1 FROM children WHERE practice = ? AND lower(name) = lower(?)', practice, name),
    change(practice: string, id: string, { words, ...c }: Change) {
      const row = mine(practice, id)
      if (!row) return false
      const next = { sound: c.sound ?? row.sound, position: c.position ?? row.position, note: c.note ?? row.note }
      const lists = JSON.parse(row.lists) as Record<string, Word[]>
      if (words) lists[describe(next.sound, next.position)] = words
      run('UPDATE children SET sound = ?, position = ?, note = ?, lists = ? WHERE code = ?', next.sound, next.position, next.note, JSON.stringify(lists), id)
      return true
    },
    async removeChild(practice: string, id: string) {
      if (!mine(practice, id)) return false
      await dropClips('child', id)
      run('DELETE FROM filed WHERE owner = ?', id)
      return run('DELETE FROM children WHERE code = ?', id) > 0
    },
    /** Marks a try as heard, or brings it back. False if it is not theirs or its clip has already gone. */
    review(practice: string, id: string, heard: boolean) {
      const theirs = 'child IN (SELECT code FROM children WHERE practice = ?)'
      return heard ? run(`UPDATE tries SET reviewed = ? WHERE id = ? AND reviewed IS NULL AND ${theirs}`, Date.now(), id, practice) > 0
        : run(`UPDATE tries SET reviewed = NULL WHERE id = ? AND reviewed > ? AND ${theirs}`, id, Date.now() - UNDO, practice) > 0
    },
    clip(p: { id: string; demo: boolean }, id: string) {
      return one<{ clip: string }>(
        `SELECT clip FROM tries WHERE id = ? AND clip IS NOT NULL AND reviewed IS NULL AND at > ? AND child IN (SELECT code FROM children WHERE practice = ?)`,
        id, Date.now() - (p.demo ? KEEP.demo : KEEP.real), p.id)?.clip
    },

    session(id: string, zone: string): Session | undefined {
      const c = childRow(id)
      if (!c) return
      const today = dayNumber(Date.now(), zone)
      const days = new Set(all<{ at: number }>('SELECT at FROM tries WHERE child = ?', id).map((t) => dayNumber(t.at, zone)))
      let streak = 0
      while (days.has(today - 1 - streak)) streak++
      return {
        code: id, name: c.guest ? '' : c.name, focus: describe(c.sound, c.position), days: streak, guest: !!c.guest, demo: !!c.demo,
        words: wordsFor({ ...c, lists: JSON.parse(c.lists) }),
      }
    },
    /** What a parent can see: the scores, without recordings or the therapist's note. */
    parent(id: string, zone: string): { demo: boolean; child: ChildRecord } | undefined {
      const c = childRow(id)
      return c && { demo: !!c.demo, child: { ...record(c, !!c.demo, zone), flags: [], note: '', lists: {}, filedAt: null, canFile: false } }
    },
    lastFiled,
    filed: (owner: string, week: string) => one<{ file: string }>('SELECT file FROM filed WHERE owner = ? AND week = ?', owner, week),
    filedBy: (file: string) => one<{ owner: string }>('SELECT owner FROM filed WHERE file = ?', file)?.owner,
    setFiled: (owner: string, week: string, file: string, at: number) => run('INSERT OR REPLACE INTO filed VALUES (?, ?, ?, ?)', owner, week, file, at),
    /** The weekly run has no viewer, so it uses the time zone that the therapist last used. */
    setZone: (practice: string, zone: string) => run('UPDATE practices SET zone = ? WHERE id = ? AND zone != ?', zone, practice, zone),
    realPractices: () => all<{ id: string; name: string; zone: string }>('SELECT id, name, zone FROM practices WHERE demo = 0').map((p) => ({ ...p, demo: false })),
    practiceNamed: (name: string) => !!one('SELECT 1 FROM practices WHERE demo = 0 AND lower(name) = lower(?)', name),
    async addTry(child: string, t: Attempt) {
      const id = randomUUID()
      const clip = t.clip && t.label !== 'correct' ? `${id}.${t.type?.startsWith('audio/mp4') ? 'm4a' : 'weba'}` : null
      if (clip) await writeFile(join(clips, clip), t.clip!, { mode: 0o600 })
      run('INSERT INTO tries (id, child, run, word, label, heard, at, clip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, child, t.run, t.word.word, t.label, t.heard, Date.now(), clip)
    },
  }
}
export type Store = ReturnType<typeof openStore>
