import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { openStore } from './db.ts'

// Run with: npm run add-practice
const ask = createInterface({ input: process.stdin, output: process.stdout })
const name = (await ask.question('Practice name: ')).trim()
const passcode = (await ask.question('Passcode, at least 10 characters: ')).trim()
ask.close()
if (!name || passcode.length < 10) {
  console.error('Nothing was saved. A practice needs a name and a passcode of at least 10 characters.')
  process.exit(1)
}
const store = openStore(process.env.TRILL_DATA ?? join(import.meta.dirname, '..', 'data'))
// Two practices with one name would share a folder in Box.
if (store.practiceNamed(name)) { console.error('Nothing was saved. That practice already exists.'); process.exit(1) }
if (store.findByPasscode(passcode)) { console.error('Nothing was saved. Please choose a different passcode.'); process.exit(1) }
store.addPractice(name, passcode)
store.close()
console.log(`${name} can now sign in.`)
