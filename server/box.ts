import { gateway } from './connectors.ts'

// The Box connector can create folders and files, replace files and read them. It cannot rename or delete.

export class BoxError extends Error {
  status: number
  constructor(status: number, detail: string) { super(`Box answered ${status}: ${detail.slice(0, 200)}`); this.status = status }
}
type Conflict = { context_info?: { conflicts?: { id: string } | { id: string }[] } }

async function call(path: string, init?: RequestInit) {
  const base = await gateway('box')
  if (!base) throw new Error('The Box connector is not available.')
  const send = () => fetch(base + path, { ...init, signal: AbortSignal.timeout(30_000) })
  // The gateway sometimes fails to reach Box for a few seconds, often after a quiet time.
  // Only its own errors are tried again, because then Box has done nothing yet.
  for (const wait of [1000, 2000, 4000, 8000]) {
    const res = await send()
    if (res.status < 500 || !(await res.clone().text()).includes('gateway error')) return res
    await new Promise((done) => setTimeout(done, wait))
  }
  return send()
}
const fail = async (res: Response) => new BoxError(res.status, await res.text())
/** Box answers 409 with the item that already has the name. */
const existing = async (res: Response) => {
  const found = (await res.json() as Conflict).context_info?.conflicts
  return (Array.isArray(found) ? found[0] : found)?.id
}

/** Gives the id of a folder, and creates it when it is not there. */
export async function folder(name: string, parent = '0'): Promise<string> {
  const res = await call('/2.0/folders', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, parent: { id: parent } }),
  })
  if (res.ok) return (await res.json() as { id: string }).id
  const id = res.status === 409 ? await existing(res) : undefined
  if (id) return id
  throw await fail(res)
}

const form = (attributes: object, pdf: Buffer<ArrayBuffer>) => {
  const data = new FormData()
  data.append('attributes', JSON.stringify(attributes)) // Box needs this before the file.
  data.append('file', new Blob([pdf], { type: 'application/pdf' }), 'report.pdf')
  return data
}
const uploaded = async (res: Response) => (await res.json() as { entries: { id: string }[] }).entries[0].id

/** Saves a new version of a file. False if somebody has deleted the file in Box. */
export async function replace(file: string, pdf: Buffer<ArrayBuffer>) {
  const res = await call(`/upload/files/${file}/content`, { method: 'POST', body: form({}, pdf) })
  if (res.ok) return true
  if (res.status === 404 || res.status === 410) return false
  throw await fail(res)
}
/** Creates a file. If the name is taken, it gives the id of the file that has it. */
export async function create(name: string, parent: string, pdf: Buffer<ArrayBuffer>): Promise<{ id: string; taken: boolean }> {
  const res = await call('/upload/files/content', { method: 'POST', body: form({ name, parent: { id: parent } }, pdf) })
  if (res.ok) return { id: await uploaded(res), taken: false }
  const id = res.status === 409 ? await existing(res) : undefined
  if (id) return { id, taken: true }
  throw await fail(res)
}
export async function read(file: string): Promise<Buffer | undefined> {
  const res = await call(`/2.0/files/${file}/content`)
  if (res.ok) return Buffer.from(await res.arrayBuffer())
  if (res.status === 404 || res.status === 410) return
  throw await fail(res)
}
