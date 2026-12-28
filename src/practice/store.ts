import { useSyncExternalStore } from 'react'
import { builtIn, describe, openSessions, positions, type Position, type Session, type Word } from './words'

export type Flag = { id: string; day: string; target: string; heard: string | null }
export type Day = { day: string; clear: number; said: number }
type Base = {
  code: string; name: string; sound: string; position: Position
  /** Days since the last practice, or null if there has not been one. */
  lastDays: number | null
  week: Day[]; flags: Flag[]
}
export type Child = Base & { focus: string; days: number; clear: number; said: number; words: Word[]; note: string }

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const week = (scores: Record<string, number>): Day[] =>
  weekdays.map((day) => ({ day, clear: scores[day] ?? 0, said: day in scores ? 10 : 0 }))

/** The sample caseload, in a sample week where today is Sunday. Phase 4 replaces this with the server's data. */
const sample: Base[] = [
  { code: 'ada', name: 'Ada', sound: 'k', position: 'at the start', lastDays: 0,
    week: week({ Monday: 6, Wednesday: 7, Thursday: 8, Saturday: 8, Sunday: 9 }), flags: [
      { id: 'a1', day: 'Monday', target: 'key', heard: 'tea' },
      { id: 'a2', day: 'Wednesday', target: 'car', heard: 'tar' },
      { id: 'a3', day: 'Thursday', target: 'cap', heard: null },
    ] },
  { code: 'tobi', name: 'Tobi', sound: 'f', position: 'at the start', lastDays: 1,
    week: week({ Tuesday: 8, Friday: 8, Saturday: 9 }), flags: [
      { id: 't1', day: 'Tuesday', target: 'four', heard: 'pour' },
      { id: 't2', day: 'Friday', target: 'foot', heard: 'put' },
    ] },
  { code: 'mia', name: 'Mia', sound: 's', position: 'at the start', lastDays: 6, week: week({ Monday: 6 }), flags: [] },
]

type Edit = { sound?: string; position?: Position; note?: string; lists?: Record<string, Word[]> }
type Saved = {
  added: { code: string; name: string; sound: string; position: Position }[]
  reviewed: string[]
  removed: string[]
  edits: Record<string, Edit>
}
const KEY = 'trill-sample-2'
const blank: Saved = { added: [], reviewed: [], removed: [], edits: {} }

function read(): Saved {
  try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return blank }
}
let saved = read()
const listeners = new Set<() => void>()
function write(next: Saved) {
  saved = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* Private windows may refuse. The page still works. */ }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { saved = read(); l() } }
  listeners.add(l)
  addEventListener('storage', onStorage)
  return () => { listeners.delete(l); removeEventListener('storage', onStorage) }
}

function caseload(s: Saved): Child[] {
  const added: Base[] = s.added.map((c) => ({ ...c, lastDays: null, week: week({}), flags: [] }))
  return [...sample, ...added].filter((c) => !s.removed.includes(c.code)).map((c) => {
    const edit = s.edits[c.code] ?? {}
    const sound = edit.sound ?? c.sound
    const position = edit.position ?? c.position
    const focus = describe(sound, position)
    return {
      ...c, sound, position, focus, note: edit.note ?? '',
      words: edit.lists?.[focus] ?? builtIn(sound, position),
      flags: c.flags.filter((f) => !s.reviewed.includes(f.id)),
      days: c.week.filter((d) => d.said).length,
      clear: c.week.reduce((n, d) => n + d.clear, 0),
      said: c.week.reduce((n, d) => n + d.said, 0),
    }
  })
}

export function useCaseload() {
  const s = useSyncExternalStore(subscribe, () => saved)
  return { children: caseload(s), changed: s.added.length + s.reviewed.length + s.removed.length + Object.keys(s.edits).length > 0 }
}
export const useChild = (code: string) => useCaseload().children.find((c) => c.code === code)

/** The session behind a practice link. */
export function findSession(code: string): Session | undefined {
  if (Object.hasOwn(openSessions, code)) return openSessions[code]
  const c = caseload(saved).find((x) => x.code === code)
  return c && { name: c.name, focus: c.focus, days: { ada: 1, tobi: 2 }[code] ?? 0, words: c.words.slice(0, 10) }
}

export function addChild(name: string, sound: string, position: Position) {
  const code = crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '').slice(0, 10)
  write({ ...saved, added: [...saved.added, { code, name, sound, position }] })
  return code
}
/** Deletes a child and everything saved about them. Only a sample child's code is remembered, so that the child stays hidden. */
export function removeChild(code: string) {
  const { [code]: _gone, ...edits } = saved.edits
  const isSample = sample.some((c) => c.code === code)
  write({ ...saved, edits, added: saved.added.filter((c) => c.code !== code), removed: isSample ? [...saved.removed, code] : saved.removed })
}
export const review = (id: string) => write({ ...saved, reviewed: [...saved.reviewed, id] })
export const undoReview = (id: string) => write({ ...saved, reviewed: saved.reviewed.filter((r) => r !== id) })
export const resetSample = () => write(blank)

const edit = (code: string, change: Edit) => write({ ...saved, edits: { ...saved.edits, [code]: { ...saved.edits[code], ...change } } })
export const setTarget = (code: string, sound: string, position: Position) => edit(code, { sound, position })
export const setNote = (code: string, note: string) => edit(code, { note })
export const setWords = (c: Child, words: Word[]) => edit(c.code, { lists: { ...saved.edits[c.code]?.lists, [c.focus]: words } })
export const nextPosition = (p: Position): Position | undefined => positions[positions.indexOf(p) + 1]

/** A stand-in for the real sign-in, which the server will handle. It protects nothing but sample data. */
const SIGNED_IN = 'trill-signed-in'
export const samplePasscode = 'birdsong'
export const isSignedIn = () => sessionStorage.getItem(SIGNED_IN) === 'yes'
export const signIn = () => sessionStorage.setItem(SIGNED_IN, 'yes')
export const signOut = () => sessionStorage.removeItem(SIGNED_IN)
