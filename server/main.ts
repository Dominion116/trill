import { join } from 'node:path'
import { buildApp } from './app.ts'
import { openStore } from './db.ts'

const root = join(import.meta.dirname, '..')
const data = process.env.TRILL_DATA ?? join(root, 'data')
const store = openStore(data)
const app = await buildApp({ store, data, dist: join(root, 'dist'), check: process.env.TRILL_CHECK === '1' })

// Timers stop while the Sprite sleeps, so expired clips are also cleared at every start. They are never served in between.
const sweep = () => store.sweep().catch((e) => app.log.error(e))
await sweep()
const timer = setInterval(sweep, 60_000)

await app.listen({ port: Number(process.env.PORT ?? 8080), host: '0.0.0.0' })
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => {
  clearInterval(timer)
  void app.close().then(() => { store.close(); process.exit(0) })
})
