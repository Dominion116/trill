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
let state: State = { status: 'loading', practice: { name: '', temporary: false, children: [] }, unsaved: false }
const listeners = new Set<() => void>()
/** Goes up with every change that is made here, so that an older answer from the server can be ignored. */
let version = 0
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((l) => l()) }
const setChildren = (change: (all: ChildRecord[]) => ChildRecord[]) => { version++; set({ practice: { ...state.practice, children: change(state.practice.children) } }) }

let loading: Promise<void> | undefined
/** Several parts of a page can ask at once, and they share one request. */
const load = () => (loading ??= fetchPractice().finally(() => { loading = undefined }))
async function fetchPractice() {
  const from = version
  try {
    const practice = await api<PracticeRecord>(`/practice?zone=${encodeURIComponent(zone)}`)
    if (from === version || state.status !== 'ready') set({ practice, status: 'ready' })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) set({ status: 'out' })
    else if (state.status !== 'ready') set({ status: 'error' })
  }
}
export const reload = () => { set({ status: 'loading' }); return load() }

const CHECK_MS = 15_000, CHECKS = 40
/** The signed-in practice. It loads when a page first asks for it, and again when somebody returns to the page. New tries also appear by themselves for ten minutes. */
export function usePractice() {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
  useEffect(() => {
    void load()
    const again = () => { if (document.visibilityState === 'visible' && !waiting.size) void load() }
    let left = CHECKS
    // It stops after a while, because a page that is left open would keep the server awake.
    const timer = setInterval(() => { if (left-- > 0) again() }, CHECK_MS)
    const back = () => { left = CHECKS; again() }
    document.addEventListener('visibilitychange', back)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', back) }
  }, [])
  return { ...s, children: s.practice.children.map(complete) }
}

/** Runs a change on the server. If it fails, the page says so and goes back to what was saved. */
async function save(work: Promise<unknown>) {
  version++
  try { await work; return true } catch { set({ unsaved: true }); version++; void load(); return false } finally { version++ }
}
export const dismissUnsaved = () => set({ unsaved: false })

export const addChild = async (name: string, sound: string, position: Position) => {
  const { code } = await api<{ code: string }>('/children', 'POST', { name, sound, position })
  await loading // An earlier request would not have the new child.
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

/** Starts practice on this device with a nickname, and gives the child's code. */
export const startPractice = async (name: string) => (await api<{ code: string }>('/start', 'POST', { name })).code
/** Creates a practice, or keeps the temporary one that is already on this device. */
export const createPractice = (name: string, passcode: string) => api('/practices', 'POST', { name, passcode })
export const signIn = (name: string, passcode: string) => api('/login', 'POST', { name, passcode })
export const signOut = () => api('/logout', 'POST')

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
