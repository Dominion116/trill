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

/** Plays a short birdsong trill: a quick run of falling chirps. */
export function trill() {
  if (!('AudioContext' in window)) return
  ctx ??= new AudioContext()
  void ctx.resume()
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
