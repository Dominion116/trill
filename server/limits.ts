/** Counts events in a fixed window. Returns true while there is room for one more. */
export function limiter(max: number, windowMs: number) {
  const seen = new Map<string, { n: number; until: number }>()
  return (key = '') => {
    const now = Date.now()
    if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k)
    let entry = seen.get(key)
    if (!entry || entry.until < now) seen.set(key, entry = { n: 0, until: now + windowMs })
    return ++entry.n <= max
  }
}
