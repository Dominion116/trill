// The second address, on Cloudflare Pages. It holds the pictures and scripts, and passes everything else to the Sprite,
// so both addresses always show the same app and the same data.
const SPRITE = 'https://trill-busgz.sprites.app'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (request.method === 'GET' && /^\/(assets|art)\//.test(url.pathname)) {
      const file = await env.ASSETS.fetch(request)
      if (file.ok || file.status === 304) return file
    }
    try {
      return await fetch(new Request(SPRITE + url.pathname + url.search, request), { redirect: 'manual' })
    } catch {
      return new Response('Trill could not be reached. Please try again in a moment.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '10' } })
    }
  },
}
