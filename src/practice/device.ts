/** The last child who practised on this device, so that a parent can open that child's week without a link. */
const KEY = 'trill-child'
export function lastChild() { try { return localStorage.getItem(KEY) ?? undefined } catch { return undefined } }
export function rememberChild(code: string) { try { localStorage.setItem(KEY, code) } catch { /* The parent can still use their link. */ } }
export function forgetChild() { try { localStorage.removeItem(KEY) } catch { /* Nothing was saved. */ } }
