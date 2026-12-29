import { useState } from 'react'
import { AccountForm } from '../components/account'
import { BottomBar, LegalLinks } from '../components/legal'
import { Bird, Header } from '../components/ui'
import { mainNav } from '../content'

const next = ['Add a child and choose a sound.', 'Send the child’s practice link to the family.', 'Hear the tries that went wrong, in the child’s own voice.']

/** The therapist's door: a new practice, or one that already exists. */
export function Entry() {
  const [mode, setMode] = useState<'create' | 'sign-in'>('create')
  const creating = mode === 'create'
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet app-sheet">
        <Header {...mainNav} />
        <main id="main" tabIndex={-1} className="wrap entry">
          <section className="entry__sign" aria-labelledby="sign-title">
            <p className="tag entry__tag">I’m a therapist</p>
            <h1 id="sign-title" className="section-title">{creating ? 'Create your practice.' : 'Sign in to your practice.'}</h1>
            <p className="lede">{creating ? 'It takes a name and a passcode. Your board starts empty, and it shows only the children that you add.' : 'Enter the name and the passcode that you chose.'}</p>
            <AccountForm key={mode} mode={mode} submit={creating ? 'Create my practice' : 'Sign in'} busyLabel="Opening your practice" onDone={() => location.assign('/app/therapist')}>
              <p>{creating ? 'Do you already have a practice?' : 'Are you new here?'}{' '}
                <button type="button" className="text-btn" onClick={() => setMode(creating ? 'sign-in' : 'create')}>{creating ? 'Sign in' : 'Create a practice'}</button></p>
              <small className="muted">By using Trill, you agree to the <a href="/terms">terms and conditions</a>. The <a href="/privacy">privacy policy</a> explains what we keep.</small>
            </AccountForm>
          </section>
          <section className="entry__side" aria-labelledby="next-title">
            <div className="entry__bird"><Bird /></div>
            <h2 id="next-title" className="section-title">This is what happens next.</h2>
            <ol className="entry__next">{next.map((t) => <li key={t}>{t}</li>)}</ol>
          </section>
        </main>
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
