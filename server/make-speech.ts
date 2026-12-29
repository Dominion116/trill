import { join } from 'node:path'
import { lineFor, NICKNAME, type Line } from '../src/practice/feedback.ts'
import { builtIn, knownWords, LIMIT, positions, soundNames } from '../src/practice/words.ts'
import { openSpeech } from './speech.ts'

// Makes the speech for every built-in word ahead of time, so that no child waits for a line to be made.
const speech = await openSpeech(process.env.TRILL_DATA ?? join(import.meta.dirname, '..', 'data'))
const lines = new Set([NICKNAME, ...[...knownWords].map((word) => `${word}.`)])
for (const line of ['check', 'heard', 'help', 'silent', 'failed'] as Line[]) lines.add(lineFor(line))
for (const last of [false, true]) lines.add(lineFor('unclear', { last }))
for (let n = 1; n <= LIMIT; n++) lines.add(lineFor('hello', { words: n }))
for (let stars = 0; stars <= LIMIT; stars++) lines.add(lineFor('done', { words: LIMIT, stars }))
for (const word of soundNames.flatMap((s) => positions.flatMap((p) => builtIn(s, p)))) {
  for (const line of ['ready', 'correct'] as Line[]) lines.add(lineFor(line, { word }))
  for (const line of ['slip', 'other'] as Line[]) for (const last of [false, true]) lines.add(lineFor(line, { word, last }))
}

const left = [...lines]
let failed = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let line = left.pop(); line; line = left.pop()) await speech(line).catch(() => failed++)
}))
console.log(`Lines ready: ${lines.size - failed} of ${lines.size}.${failed ? ' Run this again to make the rest.' : ''}`)
if (failed) process.exitCode = 1
