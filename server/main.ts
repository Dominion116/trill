import { appendFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import Fastify from 'fastify'
import serveStatic from '@fastify/static'
import { checkPairs } from '../src/practice/words.ts'
import { gateway, listen } from './connectors.ts'
import { label } from './scoring.ts'

const root = join(import.meta.dirname, '..')
const data = process.env.TRILL_DATA ?? join(root, 'data')
await mkdir(data, { recursive: true })

// Request logging stays off because practice links contain a child's code.
const app = Fastify({ logger: { level: 'warn' }, bodyLimit: 2 * 1024 * 1024 })

app.addHook('onSend', async (_req, reply) => {
  reply.headers({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'microphone=(self)' })
})
app.addContentTypeParser(/^audio\//, { parseAs: 'buffer' }, (_req, body, done) => done(null, body))

app.get('/api/health', async () => ({ ok: true, deepgram: !!await gateway('deepgram'), box: !!await gateway('box') }))

/** The voice check, for adults only. It is off unless TRILL_CHECK is set, because each clip costs two Deepgram requests. */
if (process.env.TRILL_CHECK === '1') {
  app.post<{ Querystring: { card?: string; said?: string } }>('/api/check', async (req, reply) => {
    const { card, said } = req.query
    const pair = checkPairs.find((p) => p.word === card)
    if (!pair || (said !== pair.word && said !== pair.pair)) return reply.code(400).send({ error: 'Unknown word.' })
    const clip = req.body
    if (!Buffer.isBuffer(clip) || !clip.length) return reply.code(400).send({ error: 'The recording was empty.' })
    const type = req.headers['content-type']!
    const settings = { none: [], both: [pair.word, pair.pair] }
    const [none, both] = await Promise.all(Object.values(settings).map(async (terms) => {
      const heard = await listen(clip, type, terms)
      return { ...heard, label: label(heard, pair.word, pair.pair) }
    }))
    const want = said === pair.word ? 'correct' : 'slip'
    // Only the words and scores are written down. The clip is never saved.
    await appendFile(join(data, 'check.jsonl'), JSON.stringify({ at: new Date().toISOString(), card, said, want, type, bytes: clip.length, none, both }) + '\n')
    return { want, none, both }
  })
}

await app.register(serveStatic, {
  root: join(root, 'dist'),
  setHeaders: (res, path) => {
    if (/[\\/]assets[\\/]/.test(path)) res.header('cache-control', 'public, max-age=31536000, immutable')
  },
})
app.setNotFoundHandler((req, reply) => {
  const isPage = req.method === 'GET' && !req.url.startsWith('/api/') && !/\.\w+$/.test(req.url.split('?')[0])
  return isPage ? reply.sendFile('index.html') : reply.code(404).send({ error: 'Not found.' })
})
app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
  const code = err.statusCode ?? 502
  if (code >= 500) app.log.error(err)
  return reply.code(code).send({ error: code >= 500 ? 'Something went wrong.' : err.message })
})

await app.listen({ port: Number(process.env.PORT ?? 8080), host: '0.0.0.0' })
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => void app.close().then(() => process.exit(0)))
