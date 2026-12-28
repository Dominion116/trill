const canPlay = 'AudioContext' in window
const hasVoice = 'speechSynthesis' in window
export const canSpeak = canPlay || hasVoice

let playing: AudioBufferSourceNode | undefined
let turn = 0
let voiceEnds = 0 // Some browsers never report that a voice has stopped, so each line has a longest time.
let talkedAt = -Infinity

/** Whether Trill is speaking, or stopped a moment ago. The microphone must not take that voice for the child's. */
export function talking() {
  const now = performance.now()
  if (playing || (hasVoice && speechSynthesis.speaking && now < voiceEnds)) talkedAt = now
  return now - talkedAt < 200
}

/** Reads a line with the browser's own voice, for when Trill's voice cannot be played. */
export function speak(text: string) {
  if (!hasVoice) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'
  u.rate = 0.85
  voiceEnds = performance.now() + 2000 + text.length * 120
  speechSynthesis.speak(u)
}

let ctx: AudioContext | undefined

/** Phones allow sound only after a tap, so this runs inside one. */
export function wakeSound() {
  if (!canPlay) return
  ctx ??= new AudioContext()
  void ctx.resume()
}
export function hush() {
  turn++
  playing?.stop()
  playing = undefined
  if (hasVoice) speechSynthesis.cancel()
}
const fetched = new Map<string, Promise<ArrayBuffer>>()
function load(url: string) {
  let line = fetched.get(url)
  if (!line) {
    line = fetch(url, { signal: AbortSignal.timeout(20_000) }).then((res) => {
      if (!res.ok) throw new Error(String(res.status))
      return res.arrayBuffer()
    })
    fetched.set(url, line)
    line.catch(() => fetched.delete(url))
  }
  return line
}
/** Fetches lines before they are needed, a few at a time. */
export function prepare(urls: string[]) {
  if (!canPlay) return
  const left = [...urls]
  for (let i = 0; i < 3; i++) void (async () => {
    for (let url = left.shift(); url; url = left.shift()) await load(url).catch(() => {})
  })()
}

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
/** How long the birdsong lasts, so that a line can follow it. */
export const TRILL_MS = 850

/** Plays a line from the server. If it cannot be played soon, the browser's own voice reads the text. */
export async function say(url: string, text: string, delay = 0) {
  hush()
  const mine = turn, pause = wait(delay)
  try {
    if (!ctx) throw new Error('Sound is not ready.')
    const line = await Promise.race([load(url), wait(4000).then(() => { throw new Error('The line is late.') })])
    // Decoding empties what it is given, so it gets a copy.
    const buffer = await ctx.decodeAudioData(line.slice(0))
    await pause
    if (mine !== turn) return
    const source = (playing = ctx.createBufferSource())
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = () => { if (playing === source) playing = undefined }
    source.start()
  } catch {
    await pause
    if (mine === turn) speak(text)
  }
}
/** Reads one word aloud. Call it from a tap. */
export function sayWord(word: string) {
  wakeSound()
  void say(`/api/word/${encodeURIComponent(word)}`, word)
}

/** Plays a short birdsong trill: a quick run of falling chirps. */
export function trill() {
  wakeSound()
  if (!ctx) return
  for (let i = 0; i < 9; i++) {
    const t = ctx.currentTime + 0.02 + i * 0.075
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const top = 3300 + Math.sin(i * 0.9) * 450
    osc.frequency.setValueAtTime(top, t)
    osc.frequency.exponentialRampToValueAtTime(top * 0.68, t + 0.06)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.066)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.07)
  }
}
