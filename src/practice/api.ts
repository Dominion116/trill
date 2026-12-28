export class ApiError extends Error {
  status: number
  constructor(status: number) { super(`The server answered ${status}.`); this.status = status }
}

export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

export async function api<T>(path: string, method = 'GET', body?: Blob | object, keepalive = false): Promise<T> {
  const clip = body instanceof Blob
  const res = await fetch(`/api${path}`, {
    method, keepalive, body: clip ? body : body && JSON.stringify(body),
    headers: body ? { 'content-type': clip ? body.type : 'application/json' } : {},
  })
  // A site without the server answers with a web page instead of JSON.
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new ApiError(res.status)
  return res.json() as Promise<T>
}
