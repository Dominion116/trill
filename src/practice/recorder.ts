import { useCallback, useEffect, useRef, useState } from 'react'
import { talking } from '../sound'

export type MicState = 'off' | 'asking' | 'on' | 'blocked' | 'missing' | 'unsupported'

const LOUD = 0.035 // Level that counts as a voice, from 0 to 1.
const QUIET_MS = 800 // Silence after a word that ends the recording.
const MAX_MS = 5000

/** Opens the microphone, reports its level, and records one short clip at a time. */
export function useRecorder(onLevel: (level: number) => void) {
  const [state, setState] = useState<MicState>('off')
  const [heard, setHeard] = useState(false)
  const stream = useRef<MediaStream>(undefined)
  const ctx = useRef<AudioContext>(undefined)
  const frame = useRef(0)
  const loudAt = useRef(0)
  const stopClip = useRef<() => void>(undefined)
  const alive = useRef(true)
  const report = useRef(onLevel)
  report.current = onLevel

  const close = useCallback(() => {
    cancelAnimationFrame(frame.current)
    stopClip.current?.()
    stream.current?.getTracks().forEach((t) => { t.onended = null; t.stop() })
    void ctx.current?.close()
    stream.current = ctx.current = undefined
  }, [])

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; close() }
  }, [close])

  const open = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !('MediaRecorder' in window)) return setState('unsupported')
    setState('asking')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      if (!alive.current) return s.getTracks().forEach((t) => t.stop())
      stream.current = s
      s.getTracks().forEach((t) => { t.onended = () => { close(); setState('missing') } })
      const audio = (ctx.current = new AudioContext())
      void audio.resume()
      const analyser = audio.createAnalyser()
      analyser.fftSize = 1024
      audio.createMediaStreamSource(s).connect(analyser)
      const data = new Float32Array(analyser.fftSize)
      const tick = () => {
        analyser.getFloatTimeDomainData(data)
        const level = Math.min(1, Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length) * 4)
        if (level > LOUD * 4 && !talking()) { loudAt.current = performance.now(); setHeard(true) }
        report.current(level)
        frame.current = requestAnimationFrame(tick)
      }
      tick()
      setState('on')
    } catch (e) {
      const name = (e as DOMException).name
      setState(name === 'NotAllowedError' || name === 'SecurityError' ? 'blocked' : 'missing')
    }
  }

  /** Records until the speaker goes quiet, `stop` is called or time runs out. Gives null if nobody spoke. */
  const record = () => new Promise<Blob | null>((resolve, reject) => {
    if (!stream.current) return reject(new Error('The microphone is off.'))
    const type = ['audio/webm;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
    const rec = new MediaRecorder(stream.current, type ? { mimeType: type } : undefined)
    const parts: Blob[] = []
    const began = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const spoke = loudAt.current > began
      if (now - began > MAX_MS || (spoke && now - loudAt.current > QUIET_MS)) stop()
    }, 80)
    const stop = () => { clearInterval(timer); if (rec.state !== 'inactive') rec.stop() }
    stopClip.current = stop
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
    rec.onerror = () => { clearInterval(timer); reject(new Error('The recording failed.')) }
    rec.onstop = () => resolve(loudAt.current > began ? new Blob(parts, { type: rec.mimeType }) : null)
    rec.start()
  })

  return { state, heard, open, close, record, stop: () => stopClip.current?.() }
}
