import { useRef, useState, type FormEvent } from 'react'
import { BottomBar, LegalLinks } from '../components/legal'
import { Bird, Header, SplitCta } from '../components/ui'
import { ApiError } from '../practice/api'
import { openDemo, signIn } from '../practice/store'

export function Entry() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const [demo, setDemo] = useState<'idle' | 'opening' | 'failed'>('idle')
  const tryDemo = async () => {
    setDemo('opening')
    try { await openDemo(); location.assign('/app/therapist') } catch { setDemo('failed') }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const value = input.current!.value.trim()
    const fail = (problem: string) => { setError(problem); input.current!.focus() }
    if (!value) return fail('Enter your practice’s passcode.')
    setBusy(true)
    try {
      await signIn(value)
      location.assign('/app/therapist')
    } catch (e) {
      setBusy(false)
      const status = e instanceof ApiError ? e.status : 0
      fail(status === 401 ? 'That passcode does not match a practice. Check the spelling, then try again.'
        : status === 429 ? 'There have been too many tries. Wait ten minutes, then try again.'
        : 'Trill could not be reached. Check your internet connection, then try again.')
    }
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
                  {error || 'Your practice chose it when it set up Trill.'}
                </small>
              </div>
              <button type="submit" className="btn btn--primary" aria-busy={busy} disabled={busy}>
                {busy ? 'Opening your practice' : 'Sign in'}
              </button>
              <small className="muted">By using Trill, you agree to the <a href="/terms">terms and conditions</a>. The <a href="/privacy">privacy policy</a> explains what we keep.</small>
            </form>
          </section>
          <section className="entry__demo" aria-labelledby="demo-title">
            <div className="entry__bird"><Bird /></div>
            <h2 id="demo-title" className="section-title">You can look around without signing in.</h2>
            <p>The sample practice has three made-up children and a week of made-up scores. The copy that you open is yours alone, and it is deleted a day after your last visit.</p>
            <button type="button" className="btn btn--dark" onClick={tryDemo} disabled={demo === 'opening'}>{demo === 'opening' ? 'Opening the demo' : 'Try the demo'}</button>
            {demo === 'failed' && <p role="alert">The demo could not be opened. Please try again in a moment.</p>}
            <div className="entry__self">
              <p>You can also be the child and say the words yourself.</p>
              <SplitCta href="/app/practice/try">Try a session</SplitCta>
            </div>
          </section>
        </main>
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
