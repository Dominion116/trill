import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { readdir, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, wordsFor, type ChildRecord, type Day, type Flag, type Label, type Position, type PracticeRecord, type Session, type Word } from '../src/practice/words.ts'

const MINUTE = 60_000, DAY = 24 * 60 * MINUTE
/** How long a flagged clip can be kept. A practice is temporary until somebody gives it a name and a passcode. */
const KEEP = { saved: 30 * DAY, temporary: DAY }
/** A clip marked as heard can be brought back for this long, and is then deleted. */
const UNDO = MINUTE
/** A temporary practice is deleted this long after it was last used. */
const TEMPORARY = DAY
const LOGIN = 30 * DAY

type Practice = { id: string; name: string; temporary: number; passcode: string | null }
type ChildRow = { code: string; practice: string; name: string; sound: string; position: Position; note: string; lists: string }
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
    CREATE TABLE IF NOT EXISTS practices (id TEXT PRIMARY KEY, name TEXT NOT NULL, temporary INTEGER NOT NULL, passcode TEXT, seen INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS logins (token TEXT PRIMARY KEY, practice TEXT NOT NULL REFERENCES practices ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS children (
      code TEXT PRIMARY KEY, practice TEXT NOT NULL REFERENCES practices ON DELETE CASCADE, name TEXT NOT NULL, sound TEXT NOT NULL,
      position TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', lists TEXT NOT NULL DEFAULT '{}');
    CREATE TABLE IF NOT EXISTS tries (
      id TEXT PRIMARY KEY, child TEXT NOT NULL REFERENCES children ON DELETE CASCADE, run TEXT NOT NULL, word TEXT NOT NULL,
      label TEXT NOT NULL, heard TEXT, at INTEGER NOT NULL, clip TEXT, reviewed INTEGER);
    CREATE INDEX IF NOT EXISTS tries_child ON tries (child, at);
    CREATE TABLE IF NOT EXISTS filed (owner TEXT NOT NULL, week TEXT NOT NULL, file TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, week));
    CREATE INDEX IF NOT EXISTS children_practice ON children (practice);
  `)
  const one = <T>(sql: string, ...args: (string | number | null)[]) => db.prepare(sql).get(...args) as T | undefined
  const all = <T>(sql: string, ...args: (string | number | null)[]) => db.prepare(sql).all(...args) as T[]
  // Added after the first release, for the weekly reports.
  const has = (column: string) => !!one("SELECT 1 FROM pragma_table_info('practices') WHERE name = ?", column)
  if (!has('zone')) db.exec("ALTER TABLE practices ADD COLUMN zone TEXT NOT NULL DEFAULT 'UTC'")
  const run = (sql: string, ...args: (string | number | null)[]) => Number(db.prepare(sql).run(...args).changes)
  const together = <T>(work: () => T): T => {
    db.exec('BEGIN')
    try { const out = work(); db.exec('COMMIT'); return out } catch (e) { db.exec('ROLLBACK'); throw e }
  }

  // The first version had made-up sample practices. They are deleted here, with the columns that they used.
  if (has('demo')) together(() => db.exec(`
    DELETE FROM practices WHERE demo = 1;
    DELETE FROM filed WHERE owner LIKE 'demo:%';
    ALTER TABLE practices RENAME COLUMN demo TO temporary;
    ALTER TABLE children DROP COLUMN guest;
    ALTER TABLE tries DROP COLUMN sample;
  `))

  const addChild = (practice: string, name: string, sound: string, position: Position) => {
    const id = code()
    run('INSERT INTO children (code, practice, name, sound, position) VALUES (?, ?, ?, ?, ?)', id, practice, name, sound, position)
    return id
  }

  const dayName = (at: number, zone: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: zone }).format(at)
  /** The number of whole calendar days since 1970, in the viewer's time zone. */
  const dayNumber = (at: number, zone: string) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)) / DAY

  function flags(child: string, temporary: boolean, zone: string): Flag[] {
    return all<{ id: string; word: string; heard: string | null; at: number; clip: string | null }>(
      `SELECT id, word, heard, at, clip FROM tries WHERE child = ? AND label != 'correct' AND reviewed IS NULL
       AND clip IS NOT NULL AND at > ? ORDER BY at`, child, Date.now() - (temporary ? KEEP.temporary : KEEP.saved),
    ).map((t) => ({ id: t.id, day: dayName(t.at, zone), target: t.word, heard: t.heard, clip: !!t.clip }))
  }

  const lastFiled = (owner: string) => one<{ file: string; at: number }>('SELECT file, at FROM filed WHERE owner = ? ORDER BY at DESC LIMIT 1', owner)

  function record(row: ChildRow, temporary: boolean, zone: string): ChildRecord {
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
    return {
      code: row.code, name: row.name, sound: row.sound, position: row.position, note: row.note, lists: JSON.parse(row.lists),
      lastDays: last ? today - dayNumber(last, zone) : null, week, flags: flags(row.code, temporary, zone),
      filedAt: lastFiled(row.code)?.at ?? null,
    }
  }

  const childRow = (id: string) => one<ChildRow & { temporary: number }>('SELECT c.*, p.temporary FROM children c JOIN practices p ON p.id = c.practice WHERE code = ?', id)
  const mine = (practice: string, id: string) => { const c = childRow(id); return c?.practice === practice ? c : undefined }

  async function sweep() {
    const now = Date.now()
    run('DELETE FROM logins WHERE expires < ?', now)
    run('DELETE FROM practices WHERE temporary = 1 AND seen < ?', now - TEMPORARY)
    run(`UPDATE tries SET clip = NULL WHERE clip IS NOT NULL AND (reviewed < ? OR at < ? - (
      SELECT CASE p.temporary WHEN 1 THEN ? ELSE ? END FROM children c JOIN practices p ON p.id = c.practice WHERE c.code = tries.child))`,
    now - UNDO, now, KEEP.temporary, KEEP.saved)
    // Any file that no try points to is deleted. New files get a minute, because they are written just before their row.
    const kept = new Set(all<{ clip: string }>('SELECT clip FROM tries WHERE clip IS NOT NULL').map((t) => t.clip))
    for (const name of await readdir(clips)) {
      if (kept.has(name)) continue
      const file = join(clips, name)
      const made = await stat(file).then((s) => s.mtimeMs, () => now)
      if (now - made > MINUTE) await unlink(file).catch(() => {})
    }
  }

  const scramble = (passcode: string) => {
    const salt = randomBytes(16)
    return `${salt.toString('hex')}:${scryptSync(passcode, salt, 32).toString('hex')}`
  }
  const used = (practice: string) => run('UPDATE practices SET seen = ? WHERE id = ?', Date.now(), practice)

  return {
    clips, sweep, close: () => db.close(),

    /** Makes a practice that is deleted a day after its last use, unless somebody saves it. */
    startPractice() {
      const id = randomUUID()
      run("INSERT INTO practices (id, name, temporary, seen) VALUES (?, '', 1, ?)", id, Date.now())
      return id
    },
    addPractice(name: string, passcode: string) {
      const id = randomUUID()
      run('INSERT INTO practices (id, name, temporary, passcode, seen) VALUES (?, ?, 0, ?, ?)', id, name, scramble(passcode), Date.now())
      return id
    },
    /** Keeps a temporary practice, with its children and their recordings. */
    savePractice: (id: string, name: string, passcode: string) =>
      run('UPDATE practices SET name = ?, passcode = ?, temporary = 0 WHERE id = ? AND temporary = 1', name, scramble(passcode), id) > 0,

    findPractice(name: string, passcode: string) {
      const p = one<Practice>('SELECT * FROM practices WHERE temporary = 0 AND lower(name) = lower(?)', name)
      const [salt, saved] = (p?.passcode ?? '').split(':').map((x) => Buffer.from(x, 'hex'))
      return saved && timingSafeEqual(scryptSync(passcode, salt, 32), saved) ? p!.id : undefined
    },
    login(practice: string) {
      const token = randomBytes(32).toString('hex')
      run('INSERT INTO logins VALUES (?, ?, ?)', hash(token), practice, Date.now() + LOGIN)
      return token
    },
    logout: (token: string) => run('DELETE FROM logins WHERE token = ?', hash(token)),
    whose(token: string) {
      const p = one<Practice>('SELECT p.* FROM logins l JOIN practices p ON p.id = l.practice WHERE token = ? AND expires > ?', hash(token), Date.now())
      if (p) used(p.id)
      return p && { id: p.id, name: p.name, temporary: !!p.temporary }
    },

    practice(p: { id: string; name: string; temporary: boolean }, zone: string): PracticeRecord {
      return { name: p.name, temporary: p.temporary, children: all<ChildRow>('SELECT * FROM children WHERE practice = ? ORDER BY rowid', p.id).map((c) => record(c, p.temporary, zone)) }
    },
    addChild,
    childCount: (practice: string) => one<{ n: number }>('SELECT COUNT(*) AS n FROM children WHERE practice = ?', practice)!.n,
    childNamed: (practice: string, name: string) => one<{ code: string }>('SELECT code FROM children WHERE practice = ? AND lower(name) = lower(?)', practice, name)?.code,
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
      // The recordings go at once, instead of at the next sweep.
      const names = all<{ clip: string }>('SELECT clip FROM tries WHERE clip IS NOT NULL AND child = ?', id)
      await Promise.all(names.map((n) => unlink(join(clips, n.clip)).catch(() => {})))
      run('DELETE FROM filed WHERE owner = ?', id)
      return run('DELETE FROM children WHERE code = ?', id) > 0
    },
    /** Marks a try as heard, or brings it back. False if it is not theirs or its clip has already gone. */
    review(practice: string, id: string, heard: boolean) {
      const theirs = 'child IN (SELECT code FROM children WHERE practice = ?)'
      return heard ? run(`UPDATE tries SET reviewed = ? WHERE id = ? AND reviewed IS NULL AND ${theirs}`, Date.now(), id, practice) > 0
        : run(`UPDATE tries SET reviewed = NULL WHERE id = ? AND reviewed > ? AND ${theirs}`, id, Date.now() - UNDO, practice) > 0
    },
    clip(p: { id: string; temporary: boolean }, id: string) {
      return one<{ clip: string }>(
        `SELECT clip FROM tries WHERE id = ? AND clip IS NOT NULL AND reviewed IS NULL AND at > ? AND child IN (SELECT code FROM children WHERE practice = ?)`,
        id, Date.now() - (p.temporary ? KEEP.temporary : KEEP.saved), p.id)?.clip
    },

    /** `viewer` is the practice that this device is signed in to, if there is one. */
    session(id: string, zone: string, viewer?: string): Session | undefined {
      const c = childRow(id)
      if (!c) return
      const today = dayNumber(Date.now(), zone)
      const days = new Set(all<{ at: number }>('SELECT at FROM tries WHERE child = ?', id).map((t) => dayNumber(t.at, zone)))
      let streak = 0
      while (days.has(today - 1 - streak)) streak++
      return {
        code: id, name: c.name, focus: describe(c.sound, c.position), days: streak, temporary: !!c.temporary, board: c.practice === viewer,
        words: wordsFor({ ...c, lists: JSON.parse(c.lists) }),
      }
    },
    /** What a parent can see: the scores, without recordings or the therapist's note. */
    parent(id: string, zone: string): { temporary: boolean; child: ChildRecord } | undefined {
      const c = childRow(id)
      return c && { temporary: !!c.temporary, child: { ...record(c, !!c.temporary, zone), flags: [], note: '', lists: {}, filedAt: null } }
    },
    lastFiled,
    filed: (owner: string, week: string) => one<{ file: string }>('SELECT file FROM filed WHERE owner = ? AND week = ?', owner, week),
    filedBy: (file: string) => one<{ owner: string }>('SELECT owner FROM filed WHERE file = ?', file)?.owner,
    setFiled: (owner: string, week: string, file: string, at: number) => run('INSERT OR REPLACE INTO filed VALUES (?, ?, ?, ?)', owner, week, file, at),
    /** The weekly run has no viewer, so it uses the time zone that the therapist last used. */
    setZone: (practice: string, zone: string) => run('UPDATE practices SET zone = ? WHERE id = ? AND zone != ?', zone, practice, zone),
    savedPractices: () => all<{ id: string; name: string; zone: string }>('SELECT id, name, zone FROM practices WHERE temporary = 0').map((p) => ({ ...p, temporary: false })),
    practiceNamed: (name: string) => !!one('SELECT 1 FROM practices WHERE temporary = 0 AND lower(name) = lower(?)', name),
    async addTry(child: string, t: Attempt) {
      const id = randomUUID()
      const clip = t.clip && t.label !== 'correct' ? `${id}.${t.type?.startsWith('audio/mp4') ? 'm4a' : 'weba'}` : null
      if (clip) await writeFile(join(clips, clip), t.clip!, { mode: 0o600 })
      run('INSERT INTO tries (id, child, run, word, label, heard, at, clip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, child, t.run, t.word.word, t.label, t.heard, Date.now(), clip)
      used(childRow(child)!.practice)
    },
  }
}
export type Store = ReturnType<typeof openStore>
