import { join } from 'node:path'
import { openStore } from './db.ts'
import { fileEveryReport } from './filing.ts'

// The Sprite's weekly automation runs this file.
const store = openStore(process.env.TRILL_DATA ?? join(import.meta.dirname, '..', 'data'))
const { filed, failed } = await fileEveryReport(store)
store.close()
console.log(`Reports filed: ${filed}. Reports that failed: ${failed}.`)
if (failed) process.exitCode = 1
