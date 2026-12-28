import { useRef, useState } from 'react'
import { BottomBar, LegalLinks } from '../components/legal'
import { Arrow, Bird, Header, Scene, Sparkle, SoundTile, SplitCta, StepCard, useOneShot } from '../components/ui'
import { PairGame } from '../components/PairGame'
import { Board } from '../components/Board'
import { sounds, steps } from '../content'
import { canSpeak } from '../sound'

function Sounds() {
  const track = useRef<HTMLUListElement>(null)
  const move = (dir: 1 | -1) => {
    const el = track.current!
    const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft
    const max = el.scrollWidth - el.clientWidth
    // The row wraps around, so neither arrow ever stops working.
    const left = dir === 1 && el.scrollLeft >= max - 4 ? 0 : dir === -1 && el.scrollLeft <= 4 ? max : el.scrollLeft + dir * step
    el.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  return (
    <section className="wrap sounds" id="sounds" aria-labelledby="sounds-title">
      <h2 id="sounds-title" className="sounds__title">
        Trill covers seven sounds that children often practise in therapy.
        {canSpeak && <span> Choose a picture to hear its word.</span>}
      </h2>
      <div className="sounds__row">
        <button type="button" className="round-btn" aria-label="Show the previous sound" onClick={() => move(-1)}><Arrow dir="left" /></button>
        <ul className="sounds__track" ref={track}>
          {sounds.map((s) => <li key={s.id}><SoundTile item={s} /></li>)}
        </ul>
        <button type="button" className="round-btn" aria-label="Show the next sound" onClick={() => move(1)}><Arrow dir="right" /></button>
      </div>
    </section>
  )
}

const promises = [
  ['Children do not need an account.', 'The therapist enters a first name or a nickname, and Trill asks for nothing else about your child.'],
  ['Clear tries are not kept.', 'When a word is said correctly, Trill saves the score and deletes the recording.'],
  ['Flagged recordings are deleted.', 'Each one is removed once the therapist has reviewed it, or after 30 days at the latest.'],
  ['One outside service hears the clip.', 'Trill sends each short recording to Deepgram, which turns the speech into text so that the word can be scored. Deepgram may not use it for training.'],
]

function Lock() {
  const [bouncing, bounce] = useOneShot('is-bouncing', 800)
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className={`privacy__art ${bouncing}`} aria-expanded={open}
      onClick={() => { bounce(); setOpen(!open) }}>
      <Scene layers={[
        { art: 'mic', x: 24, y: 34, w: 28, depth: -8, tilt: -14 },
        { art: 'note', x: 79, y: 30, w: 24, depth: -12, tilt: 12 },
        { art: 'lock', x: 50, y: 58, w: 52, depth: 9 },
      ]} />
      <span className="privacy__caption">
        {open ? 'Trill never uses a child’s voice in a demonstration. An adult imitates the errors instead.' : 'Tap the lock to read one more promise.'}
      </span>
    </button>
  )
}

const cta = { href: '#try', label: 'Try a word' }

export function Landing() {
  return (
    <div className="frame" id="top">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet">
        <Header
          start={[{ href: '#how', label: 'How it works' }, { href: '#sounds', label: 'Sounds' }, { href: '#therapists', label: 'For therapists' }]}
          end={[{ href: '#privacy', label: 'Privacy' }, { href: '/app', label: 'Sign in' }]}
          cta={cta}
        />
        <main id="main" tabIndex={-1}>
          <section className="wrap hero">
            <div className="hero__tags">
              <span className="tag">Made for ages 4 to 10</span>
              <span className="tag">Ten words a session</span>
            </div>
            <Sparkle size={34} at={{ insetInlineStart: '9%', insetBlockStart: '9%' }} />
            <Sparkle size={48} at={{ insetInlineEnd: '13%', insetBlockStart: '27%' }} />
            <Sparkle size={30} at={{ insetInlineEnd: '10%', insetBlockEnd: '25%' }} />
            <h1 className="sr-only">Practise speech at home, and your therapist will hear it.</h1>
            <div className="display hero__title">
              <span aria-hidden="true">Practise speech </span>
              <span className="hero__line"><span aria-hidden="true">at home, </span><Bird /><span aria-hidden="true"> and your </span></span>
              <span aria-hidden="true" className="hero__last">
                <svg className="hero__swoosh" viewBox="0 0 130 60" fill="currentColor" aria-hidden="true">
                  <path d="M78 1C35 2 1 13 1 29c0 17 45 23 108 20-54-1-97-7-97-21C12 15 42 5 78 1Z" />
                  <path d="M108 26c1 15 5 21 21 23-16 2-20 8-21 23-1-15-5-21-21-23 16-2 20-8 21-23Z" transform="translate(0 -12)" />
                </svg>
                therapist will hear it.
              </span>
            </div>
            <div className="hero__foot" data-cta>
              <p>Trill turns speech homework into a short picture game. It listens to each word and shows the therapist how the week went.</p>
              <SplitCta href="#try">Try a word</SplitCta>
            </div>
          </section>

          <Sounds />

          <section className="wrap section" id="how" aria-labelledby="how-title">
            <div className="panel how">
              <div className="split-head">
                <h2 id="how-title" className="section-title">Trill fits around the therapy you already have.</h2>
                <p className="lede">The therapist stays in charge of the plan. Trill looks after the days between sessions.</p>
              </div>
              <div className="how__cards">{steps.map((s) => <StepCard key={s.title} {...s} />)}</div>
            </div>
          </section>

          <section className="section section--tint" id="try" data-cta aria-labelledby="try-title">
            <div className="wrap">
              <div className="split-head">
                <h2 id="try-title" className="section-title">One wrong sound can make a different word.</h2>
                <p className="lede">Therapists call these words minimal pairs. When a child aims for “key” and says “tea”, Trill can tell which sound slipped.</p>
              </div>
              <PairGame />
            </div>
          </section>

          <section className="wrap section" id="therapists" aria-labelledby="therapists-title">
            <div className="therapists">
              <div className="therapists__copy">
                <h2 id="therapists-title" className="section-title">If you are a therapist, you can hear the week before the session.</h2>
                <p className="lede">Trill keeps the tries that need your ear, so you do not have to listen to every word.</p>
                <p className="lede">You choose the sounds, and you decide when a child is ready to move on. Trill does not diagnose, and it does not replace you.</p>
                <a className="btn btn--secondary" style={{ justifySelf: 'start' }} href="/app">Open the sample practice</a>
              </div>
              <Board />
            </div>
          </section>

          <section className="wrap section section--last" id="privacy" aria-labelledby="privacy-title">
            <div className="privacy">
              <div>
                <h2 id="privacy-title" className="section-title">You always know what happens to a recording.</h2>
                <Lock />
              </div>
              <ul className="privacy__list">
                {promises.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
              </ul>
            </div>
          </section>
        </main>

        <footer className="wrap closing" data-cta>
          <div className="panel closing__panel">
            <Sparkle size={52} at={{ insetInlineStart: '6%', insetBlockStart: '14%' }} />
            <Sparkle size={30} at={{ insetInlineEnd: '10%', insetBlockStart: '52%' }} />
            <p className="closing__title display">Let therapy <span className="highlight">carry on at home</span> between sessions.</p>
            <p className="closing__text">A trill is a speech sound, and it is also the call of a songbird. We think practice should feel a little like both.</p>
            <a className="btn btn--primary" href="#try">Try a word</a>
            <div className="closing__bar">
              <p>Trill is open source under the MIT licence.</p>
              <p><a href="/design">View the design system</a></p>
              <p>The pictures are from <a href="https://github.com/microsoft/fluentui-emoji">Fluent Emoji by Microsoft</a>.</p>
            </div>
          </div>
          <LegalLinks />
        </footer>
      </div>
      <BottomBar cta={cta} />
    </div>
  )
}
