import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bird, Header, SplitCta } from '../components/ui'
import { samplePasscode, signIn } from '../practice/store'

export function Entry() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { document.title = 'Sign in | Trill' }, [])

  const open = () => { signIn(); location.assign('/app/therapist') }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const value = input.current!.value.trim()
    const problem = !value ? 'Enter your practice’s passcode.'
      : value.toLowerCase() !== samplePasscode ? 'That passcode does not match a practice. Check the spelling, then try again.' : ''
    setError(problem)
    if (problem) return input.current!.focus()
    setBusy(true)
    await new Promise((r) => setTimeout(r, 500))
    open()
  }

  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet app-sheet">
        <Header start={[{ href: '/#how', label: 'How it works' }, { href: '/#therapists', label: 'For therapists' }]}
          end={[{ href: '/#privacy', label: 'Privacy' }]} cta={{ href: '/app/practice/try', label: 'Try a session' }} />
        <main id="main" tabIndex={-1} className="wrap entry">
          <section className="entry__sign" aria-labelledby="sign-title">
            <h1 id="sign-title" className="section-title">Sign in to your practice.</h1>
            <p className="lede">This page is for therapists. Children and parents only need the link that their therapist sent.</p>
            <form className="entry__form" onSubmit={submit} noValidate>
              <div className="field">
                <label htmlFor="passcode">What is your practice’s passcode?</label>
                <input ref={input} id="passcode" type="password" autoComplete="current-password" autoCapitalize="none"
                  aria-invalid={!!error} aria-describedby="passcode-help" onChange={() => error && setError('')} />
                <small id="passcode-help" className={error ? 'field__error' : undefined} role={error ? 'alert' : undefined}>
                  {error || `In this preview, the passcode is “${samplePasscode}”.`}
                </small>
              </div>
              <button type="submit" className="btn btn--primary" aria-busy={busy} disabled={busy}>
                {busy ? 'Opening your practice' : 'Sign in'}
              </button>
            </form>
          </section>
          <section className="entry__demo" aria-labelledby="demo-title">
            <div className="entry__bird"><Bird /></div>
            <h2 id="demo-title" className="section-title">You can look around without signing in.</h2>
            <p>The sample practice has three made-up children and a week of made-up scores.</p>
            <button type="button" className="btn btn--dark" onClick={open}>Try the demo</button>
            <div className="entry__self">
              <p>You can also be the child and say the words yourself.</p>
              <SplitCta href="/app/practice/try">Try a session</SplitCta>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
