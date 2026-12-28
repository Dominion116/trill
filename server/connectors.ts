import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { Heard } from './scoring.ts'

const run = promisify(execFile)

/** Finds a connector's gateway address. The Sprite holds no keys: the gateway adds the credential to each request. */
async function find(provider: 'deepgram' | 'box'): Promise<string | undefined> {
  try {
    const { stdout } = await run('sprite-env', ['connectors', 'find', provider], { timeout: 10_000 })
    const found = JSON.parse(stdout)
    return found.match === 'connected' ? found.connector.gateway_base_url : undefined
  } catch { return undefined }
}

const known = new Map<string, string>()
/** Looks an address up once and remembers it. A missing connector is looked up again next time. */
export async function gateway(provider: 'deepgram' | 'box') {
  const url = known.get(provider) ?? await find(provider)
  if (url) known.set(provider, url)
  return url
}

/** Sends one short clip to Deepgram. `terms` are words it should listen for, which must never be the target alone. */
export async function listen(clip: Buffer, type: string, terms: string[] = []): Promise<Heard> {
  const base = await gateway('deepgram')
  if (!base) throw new Error('The Deepgram connector is not available.')
  const query = new URLSearchParams({ model: 'nova-3', language: 'en' })
  terms.forEach((t) => query.append('keyterm', t))
  const send = () => fetch(`${base}/v1/listen?${query}`, {
    method: 'POST', headers: { 'content-type': type }, body: new Uint8Array(clip), signal: AbortSignal.timeout(10_000),
  })
  // The gateway sometimes fails to reach Deepgram for a moment, so one failure is worth a second request.
  let res = await send()
  if (res.status >= 500) res = await send()
  if (!res.ok) throw new Error(`Deepgram answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const body = await res.json() as { results?: { channels?: { alternatives?: Heard[] }[] } }
  const best = body.results?.channels?.[0]?.alternatives?.[0]
  return { transcript: best?.transcript ?? '', confidence: best?.confidence ?? 0 }
}
