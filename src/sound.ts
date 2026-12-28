const canPlay = 'AudioContext' in window
export const canSpeak = 'speechSynthesis' in window

let playing: AudioBufferSourceNode | undefined
let turn = 0
let voiceEnds = 0 // Some browsers never report that a voice has stopped, so each line has a longest time.
let talkedAt = -Infinity

/** Whether Trill is speaking, or stopped a moment ago. The microphone must not take that voice for the child's. */
export function talking() {
  const now = performance.now()
  if (playing || (canSpeak && speechSynthesis.speaking && now < voiceEnds)) talkedAt = now
  return now - talkedAt < 200
}

/** Reads a word aloud with the browser's own voice. */
export function speak(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'
  u.rate = 0.85
  voiceEnds = performance.now() + 2000 + text.length * 120
  speechSynthesis.speak(u)
}

/** Reads a line aloud after the birdsong, unless something else happens first. */
export function speakAfterTrill(text: string) {
  const mine = turn
  setTimeout(() => { if (mine === turn) speak(text) }, 850)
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
    const source = (playing = ctx.createBufferSource())
    source.buffer = buffer
    source.connect(ctx.destination)
    source.onended = () => { if (playing === source) playing = undefined }
    source.start()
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
