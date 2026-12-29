import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../practice/api'
import { HELP, NICKNAME } from '../practice/feedback'
import { startPractice } from '../practice/store'
import { canSpeak, hush, say, wakeSound } from '../sound'

/** The child's door. A nickname is needed before practice can start. */
export function Start() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const name = input.current!.value.trim()
    if (!name) { setError('Please type your nickname first.'); return input.current!.focus() }
    setBusy(true)
    hush()
    try {
      location.assign(`/app/practice/${await startPractice(name)}`)
    } catch (e) {
      setBusy(false)
      const status = e instanceof ApiError ? e.status : 0
      setError(`${HELP} ${status === 429 ? 'Trill is very busy. Try again in an hour.' : status === 409 ? 'There are too many children on this device.' : 'Check the internet, then try again.'}`)
    }
  }
  return (
    <div className="frame practice">
      <div className="sheet practice__sheet">
        <header className="practice__top wrap"><a className="logo" href="/" aria-label="Trill home page">Trill</a></header>
        <main className="wrap practice__main">
          <div className="notice">
            <img src="/art/bird.webp" alt="" width="256" height="256" />
            <h1 className="section-title"><label htmlFor="nickname">What is your nickname?</label></h1>
            <form className="start" onSubmit={submit} noValidate>
              <div className="field">
                <input ref={input} id="nickname" maxLength={24} autoComplete="off" autoCapitalize="words" enterKeyHint="go" aria-invalid={!!error} aria-describedby="nickname-help"
                  onChange={() => error && setError('')} />
                <small id="nickname-help" className={error ? 'field__error' : undefined} role={error ? 'alert' : undefined}>{error || 'A grown-up can help you type it.'}</small>
              </div>
              <button type="submit" className="btn btn--primary btn--big" disabled={busy}>{busy ? 'Wait for a moment' : 'Next'}</button>
              {canSpeak && <button type="button" className="btn btn--secondary" onClick={() => { wakeSound(); void say('/api/name', NICKNAME) }}>Hear this</button>}
            </form>
          </div>
        </main>
        <div className="practice__preview wrap start__adults">
          <p>For grown-ups: please use a nickname, and not a full name. If a therapist sent your child a link, open that link instead, so that the therapist can hear the practice.</p>
          <p>By starting, you agree to the <a href="/terms">terms and conditions</a>. The <a href="/privacy">privacy policy</a> explains what we keep.</p>
        </div>
      </div>
    </div>
  )
}
