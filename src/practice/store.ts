import { useSyncExternalStore } from 'react'

export type Flag = { id: string; day: string; target: string; heard: string | null }
export type Child = {
  code: string; name: string; focus: string
  /** Days since the last practice, or null if there has not been one. */
  lastDays: number | null
  days: number; clear: number; said: number; flags: Flag[]
}

/** The sample caseload. Phase 4 replaces this file's data with the server's. */
const sample: Child[] = [
  { code: 'ada', name: 'Ada', focus: 'k at the start of words', lastDays: 0, days: 5, clear: 38, said: 50, flags: [
    { id: 'a1', day: 'Monday', target: 'key', heard: 'tea' },
    { id: 'a2', day: 'Wednesday', target: 'car', heard: 'tar' },
    { id: 'a3', day: 'Thursday', target: 'cap', heard: null },
  ] },
  { code: 'tobi', name: 'Tobi', focus: 'f at the start of words', lastDays: 1, days: 3, clear: 25, said: 30, flags: [
    { id: 't1', day: 'Tuesday', target: 'four', heard: 'pour' },
    { id: 't2', day: 'Friday', target: 'foot', heard: 'put' },
  ] },
  { code: 'mia', name: 'Mia', focus: 's at the start of words', lastDays: 6, days: 1, clear: 6, said: 10, flags: [] },
]

type Saved = { added: { code: string; name: string; focus: string }[]; reviewed: string[] }
const KEY = 'trill-sample'
const blank: Saved = { added: [], reviewed: [] }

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

export function useCaseload() {
  const s = useSyncExternalStore(subscribe, () => saved)
  const children: Child[] = [
    ...sample.map((c) => ({ ...c, flags: c.flags.filter((f) => !s.reviewed.includes(f.id)) })),
    ...s.added.map((c) => ({ ...c, lastDays: null, days: 0, clear: 0, said: 0, flags: [] })),
  ]
  return { children, changed: s.added.length + s.reviewed.length > 0 }
}
export const addedChild = (code: string) => saved.added.find((c) => c.code === code)
export function addChild(name: string, focus: string) {
  const code = crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '').slice(0, 10)
  write({ ...saved, added: [...saved.added, { code, name, focus }] })
  return code
}
export const review = (id: string) => write({ ...saved, reviewed: [...saved.reviewed, id] })
export const undoReview = (id: string) => write({ ...saved, reviewed: saved.reviewed.filter((r) => r !== id) })
export const resetSample = () => write(blank)

/** A stand-in for the real sign-in, which the server will handle. It protects nothing but sample data. */
const SIGNED_IN = 'trill-signed-in'
export const samplePasscode = 'birdsong'
export const isSignedIn = () => sessionStorage.getItem(SIGNED_IN) === 'yes'
export const signIn = () => sessionStorage.setItem(SIGNED_IN, 'yes')
export const signOut = () => sessionStorage.removeItem(SIGNED_IN)
