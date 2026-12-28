import { useEffect, useState, useSyncExternalStore } from 'react'
import { api, ApiError, zone } from './api'
import { describe, positions, wordsFor, type ChildRecord, type Position, type PracticeRecord, type Word } from './words'

export type { Day, Flag } from './words'
export type Child = ChildRecord & { focus: string; days: number; clear: number; said: number; words: Word[] }

/** Adds the totals and the current word list to a child from the server. */
export const complete = (c: ChildRecord): Child => ({
  ...c, focus: describe(c.sound, c.position), words: wordsFor(c),
  days: c.week.filter((d) => d.said).length,
  clear: c.week.reduce((n, d) => n + d.clear, 0),
  said: c.week.reduce((n, d) => n + d.said, 0),
})

type State = { status: 'loading' | 'error' | 'out' | 'ready'; practice: PracticeRecord; unsaved: boolean }
let state: State = { status: 'loading', practice: { name: '', demo: false, children: [] }, unsaved: false }
const listeners = new Set<() => void>()
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((l) => l()) }
const setChildren = (change: (all: ChildRecord[]) => ChildRecord[]) => set({ practice: { ...state.practice, children: change(state.practice.children) } })

let loading: Promise<void> | undefined
/** Several parts of a page can ask at once, and they share one request. */
const load = () => (loading ??= fetchPractice().finally(() => { loading = undefined }))
async function fetchPractice() {
  try {
    set({ practice: await api<PracticeRecord>(`/practice?zone=${encodeURIComponent(zone)}`), status: 'ready' })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) set({ status: 'out' })
    else if (state.status !== 'ready') set({ status: 'error' })
  }
}
export const reload = () => { set({ status: 'loading' }); return load() }

/** The signed-in practice. It loads when a page first asks for it, and again when somebody returns to the page. */
export function usePractice() {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
  useEffect(() => {
    void load()
    const again = () => { if (document.visibilityState === 'visible' && !waiting.size) void load() }
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [])
  return { ...s, children: s.practice.children.map(complete) }
}

/** Runs a change on the server. If it fails, the page says so and goes back to what was saved. */
async function save(work: Promise<unknown>) {
  try { await work; return true } catch { set({ unsaved: true }); void load(); return false }
}
export const dismissUnsaved = () => set({ unsaved: false })

export const addChild = async (name: string, sound: string, position: Position) => {
  const { code } = await api<{ code: string }>('/children', 'POST', { name, sound, position })
  await load()
  return code
}
/** Files the report in Box, after any change to the note has been saved. */
export async function fileReport(code: string) {
  flush()
  await sending
  const { filedAt } = await api<{ filedAt: number }>(`/children/${code}/report?zone=${encodeURIComponent(zone)}`, 'POST')
  setChildren((all) => all.map((c) => (c.code === code ? { ...c, filedAt } : c)))
}
export const removeChild = (code: string) => save(api(`/children/${code}`, 'DELETE'))

const gone = new Map<string, { code: string; at: number; flag: ChildRecord['flags'][number] }>()
export function review(code: string, id: string) {
  setChildren((all) => all.map((c) => {
    const at = c.flags.findIndex((f) => f.id === id)
    if (c.code !== code || at < 0) return c
    gone.set(id, { code, at, flag: c.flags[at] })
    return { ...c, flags: c.flags.filter((f) => f.id !== id) }
  }))
  return save(api(`/tries/${id}`, 'POST', { heard: true }))
}
export function undoReview(id: string) {
  const g = gone.get(id)
  if (g) setChildren((all) => all.map((c) => (c.code === g.code ? { ...c, flags: c.flags.toSpliced(g.at, 0, g.flag) } : c)))
  return save(api(`/tries/${id}`, 'POST', { heard: false }))
}

// Changes to a child show at once and are sent together a moment later, so that typing a note makes few requests.
type Change = { sound?: string; position?: Position; note?: string; words?: Word[] }
const waiting = new Map<string, Change>()
let timer = 0
let sending: Promise<unknown> = Promise.resolve()
function flush() {
  clearTimeout(timer)
  // Each change waits for the one before it, because their order matters.
  for (const [code, change] of waiting) sending = sending.then(() => save(api(`/children/${code}`, 'PATCH', change, true)))
  waiting.clear()
}
addEventListener('pagehide', flush)
function edit(code: string, change: Change) {
  // A word list belongs to the target it was made for, so a new target is sent on its own.
  if (waiting.get(code)?.words && (change.sound || change.position)) flush()
  waiting.set(code, { ...waiting.get(code), ...change })
  clearTimeout(timer)
  timer = window.setTimeout(flush, 500)
}
const update = (code: string, change: Partial<ChildRecord>) => setChildren((all) => all.map((c) => (c.code === code ? { ...c, ...change } : c)))
export const setTarget = (code: string, sound: string, position: Position) => { update(code, { sound, position }); edit(code, { sound, position }) }
export const setNote = (code: string, note: string) => { update(code, { note }); edit(code, { note }) }
export const setWords = (c: Child, words: Word[]) => { update(c.code, { lists: { ...c.lists, [c.focus]: words } }); edit(c.code, { words }) }
export const nextPosition = (p: Position): Position | undefined => positions[positions.indexOf(p) + 1]

export const signIn = (passcode: string) => api('/login', 'POST', { passcode })
export const signOut = () => api('/logout', 'POST')
/** Opens the visitor's own copy of the sample practice and gives the guest's code. */
export const openDemo = (how: 'board' | 'session' | 'fresh' = 'board') =>
  api<{ guest: string; board: boolean }>(`/demo${how === 'fresh' ? '?fresh=1' : `?visit=${how}`}`, 'POST')

/** Loads one thing for a page. A missing link gives 'missing', and any other problem gives 'error'. */
export function useLoaded<T>(get: () => Promise<T>) {
  const [result, setResult] = useState<T | 'loading' | 'missing' | 'error'>('loading')
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let live = true
    setResult('loading')
    get().then((v) => live && setResult(() => v), (e) => live && setResult(e instanceof ApiError && e.status === 404 ? 'missing' : 'error'))
    return () => { live = false }
    // The page decides what to load once, from its address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn])
  return [result, () => setTurn((t) => t + 1)] as const
}
