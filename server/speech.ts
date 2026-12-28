import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { speak, VOICE } from './connectors.ts'

/** Makes each line of speech once and keeps it. Gives undefined when no more may be made for now. */
export async function openSpeech(data: string, mayMake = () => true) {
  const folder = join(data, 'speech')
  await mkdir(folder, { recursive: true })
  const making = new Map<string, Promise<Buffer>>()
  const make = async (line: string, file: string) => {
    const sound = await speak(line)
    const part = `${file}.${process.hrtime.bigint()}`
    await writeFile(part, sound)
    await rename(part, file)
    return sound
  }
  return async (line: string): Promise<Buffer | undefined> => {
    const file = join(folder, `${createHash('sha256').update(`${VOICE} ${line}`).digest('hex')}.mp3`)
    const kept = await readFile(file).catch(() => undefined)
    if (kept) return kept
    let made = making.get(file)
    if (!made) {
      if (!mayMake()) return undefined
      made = make(line, file).finally(() => making.delete(file))
      making.set(file, made)
    }
    return made
  }
}
