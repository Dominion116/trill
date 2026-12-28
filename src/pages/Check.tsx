import { useCallback, useEffect, useRef, useState } from 'react'
import { useRecorder } from '../practice/recorder'
import { checkPairs } from '../practice/words'

type Result = { transcript: string; confidence: number; label: string }
type Answer = { want: string; none: Result; both: Result }

const prompts = checkPairs.flatMap((p) => [{ card: p.word, said: p.word }, { card: p.word, said: p.pair }])
const FIRST = 10 // Prompts in the short version: five pairs.

/** A private page for adults. It measures how often the scoring is right with a real voice. */
export function Check() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, Answer>>({})
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState<'no' | 'listening' | 'checking'>('no')
  const level = useRef<HTMLDivElement>(null)
  const mic = useRecorder(useCallback((v: number) => level.current?.style.setProperty('--level', v.toFixed(2)), []))
  useEffect(() => { document.title = 'Voice check | Trill' }, [])

  const record = async (at: number) => {
    if (busy === 'listening') return mic.stop()
    const p = prompts[at]
    setStatus('')
    setBusy('listening')
    try {
      const clip = await mic.record()
      if (!clip) return setStatus('Trill did not hear a word. Please try again.')
      setBusy('checking')
      const res = await fetch(`/api/check?${new URLSearchParams(p)}`, { method: 'POST', headers: { 'content-type': clip.type }, body: clip })
      if (!res.ok) throw new Error(String(res.status))
      const answer: Answer = await res.json()
      setAnswers((a) => ({ ...a, [at]: answer }))
      setIndex(at + 1)
    } catch {
      setStatus('That clip could not be checked. Please try again.')
    } finally { setBusy('no') }
  }

  const done = Object.values(answers)
  const right = (key: 'none' | 'both') => done.filter((a) => a[key].label === a.want).length
  const prompt = prompts[index]

  return (
    <div className="frame">
      <main className="sheet wrap check">
        <h1 className="section-title">Check Trill with your own voice.</h1>
        <p className="lede">
          Say each word as it is written, in your normal voice. Some are the word on the card and some are the usual slip.
          Your clips go to Deepgram to be written down, and Trill keeps the words and scores but not the recordings. Please use an adult’s voice only.
        </p>
        {mic.state !== 'on' ? (
          <>
            <button type="button" className="btn btn--primary btn--big" onClick={mic.open} disabled={mic.state === 'asking'}>Turn on the microphone</button>
            {mic.state === 'blocked' && <p role="alert">The microphone is blocked. Allow it in the browser settings, then try again.</p>}
            {mic.state === 'missing' && <p role="alert">No microphone was found. Connect one, then try again.</p>}
            {mic.state === 'unsupported' && <p role="alert">This browser cannot record sound.</p>}
          </>
        ) : (
          <>
            {prompt ? (
              <>
                <p className="muted">Word {index + 1} of {prompts.length}. {index >= FIRST ? 'The short check is finished, and every extra word makes the result more certain.' : `The short check is the first ${FIRST} words.`}</p>
                <p className="play__word">{prompt.said}</p>
              </>
            ) : <p className="lede" role="status">That was the last word. Thank you.</p>}
            <div className="meter" ref={level} aria-hidden="true"><span /></div>
            <div className="check__actions">
              {prompt && (
                <button type="button" className="btn btn--primary btn--big" disabled={busy === 'checking'} onClick={() => record(index)}>
                  {busy === 'listening' ? 'Listening' : busy === 'checking' ? 'Checking' : `Record “${prompt.said}”`}
                </button>
              )}
              {index > 0 && busy === 'no' && (
                <button type="button" className="btn btn--secondary" onClick={() => record(index - 1)}>Say “{prompts[index - 1].said}” again</button>
              )}
            </div>
            <p role="status">{status}</p>
          </>
        )}
        {done.length > 0 && (
          <section aria-labelledby="check-results">
            <h2 id="check-results">{right('none')} of {done.length} words were scored correctly.</h2>
            <p className="muted">With both words given to Deepgram as hints, {right('both')} of {done.length} were scored correctly.</p>
            <div className="check__table">
              <table>
                <thead><tr><th>Card</th><th>You said</th><th>Trill heard</th><th>Score</th><th>With hints</th></tr></thead>
                <tbody>
                  {prompts.map((p, i) => answers[i] && (
                    <tr key={i}>
                      <td>{p.card}</td><td>{p.said}</td>
                      {(['none', 'both'] as const).map((k) => {
                        const r = answers[i][k]
                        const mark = r.label === answers[i].want ? 'Right' : `Wrong (${r.label})`
                        const heard = `${r.transcript || 'nothing'}, ${Math.round(r.confidence * 100)}%`
                        return k === 'none' ? [<td key="h">{heard}</td>, <td key="m">{mark}</td>] : <td key={k}>{mark}: {heard}</td>
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
