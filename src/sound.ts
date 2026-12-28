const canPlay = 'AudioContext' in window
export const canSpeak = 'speechSynthesis' in window

/** Reads a word aloud with the browser's own voice. */
export function speak(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'
  u.rate = 0.85
  speechSynthesis.speak(u)
}

let ctx: AudioContext | undefined
let playing: AudioBufferSourceNode | undefined
let turn = 0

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
  if (canSpeak) speechSynthesis.cancel()
}
/** Plays a spoken message from the server. If it cannot be played soon, the browser's own voice reads the text. */
export async function say(url: string, text: string) {
  hush()
  const mine = turn
  try {
    if (!ctx) throw new Error('Sound is not ready.')
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error(String(res.status))
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
    if (mine !== turn) return
    playing = ctx.createBufferSource()
    playing.buffer = buffer
    playing.connect(ctx.destination)
    playing.start()
  } catch { if (mine === turn) speak(text) }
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
