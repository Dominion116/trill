import { useEffect, useState, type ReactNode } from 'react'
import { Arrow, Bird, Header, Sparkle, SoundTile, SplitCta, StepCard, vars } from '../components/ui'
import { PairGame } from '../components/PairGame'
import { Board } from '../components/Board'
import { sounds, steps } from '../content'

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((hi + 0.05) / (lo + 0.05)).toFixed(2)
}

/** name, role, and the colour it is measured against (if contrast matters) */
const colours: { group: string; items: [string, string, string?, string?][] }[] = [
  { group: 'These colours carry the page.', items: [
    ['canvas', 'This is the sheet that everything sits on.'],
    ['surface-2', 'This tints whole sections and hover states.'],
    ['hairline', 'This draws dividers and panel borders.'],
    ['ink', 'This is used for headings and body text.', 'canvas', 'on canvas'],
    ['ink-subtle', 'This is used for supporting text.', 'canvas', 'on canvas'],
  ] },
  { group: 'Purple leads, and it marks the main action.', items: [
    ['primary', 'This fills buttons, tags and the lead card.', 'on-primary', 'with white text'],
    ['primary-hover', 'This is the hover state, and it is used for links on tint.', 'surface-2', 'on tint'],
  ] },
  { group: 'These fills belong to pictures and highlights, and text on them is always ink.', items: [
    ['orange', 'This holds the bird, highlights and the lead arrow.', 'ink', 'with ink'],
    ['pink', 'This is a picture tile.', 'ink', 'with ink'],
    ['lilac', 'This is a picture tile and the quiet arrow.', 'ink', 'with ink'],
    ['sky', 'This is a picture tile and the board backdrop.', 'ink', 'with ink'],
  ] },
]

const type: [string, string, string, string, string][] = [
  ['Display', '--text-display', '1.16', '-0.035em', 'Practise speech at home.'],
  ['Section title', '--text-section', '1.12', '-0.03em', 'One wrong sound can make a different word.'],
  ['Large title', '--text-title-lg', '1.25', '-0.02em', 'Trill heard “key”.'],
  ['Title', '--text-title', '1.3', '-0.015em', 'The therapist sets the sound.'],
  ['Large body', '--text-body-lg', '1.55', '-0.01em', 'The therapist stays in charge of the plan.'],
  ['Body', '--text-body', '1.5', '0', 'Each word has its own picture.'],
  ['Small body', '--text-body-sm', '1.45', '0', 'This is a sample with set answers.'],
]

const nav = [
  { href: '#colour', label: 'Colour' }, { href: '#type', label: 'Type' }, { href: '#space', label: 'Space and shape' },
]
const navEnd = [{ href: '#components', label: 'Components' }, { href: '#motion', label: 'Motion' }]

function Section({ id, title, lede, children }: { id: string; title: string; lede: string; children: ReactNode }) {
  return (
    <section className="ds-section" id={id} aria-labelledby={`${id}-title`}>
      <h2 className="section-title" id={`${id}-title`}>{title}</h2>
      <p className="lede">{lede}</p>
      {children}
    </section>
  )
}

function MotionRow({ name, use, dur, ease }: { name: string; use: string; dur: string; ease: string }) {
  const [run, setRun] = useState(0)
  return (
    <li>
      <div><strong style={{ fontWeight: 500 }}>{name}</strong><p className="ds-meta">{use} It takes {token(dur)}.</p></div>
      <div className="ds-inline">
        <div className="ds-track" style={{ flex: '1 1 160px' }}>
          <div key={run} className={`ds-dot ${run ? 'is-running' : ''}`} style={vars({ '--d': `var(${dur})`, '--e': `var(${ease})` })} />
        </div>
        <button type="button" className="btn btn--secondary" onClick={() => setRun(run + 1)} aria-label={`Play the ${name.toLowerCase()} motion`}>Play</button>
      </div>
    </li>
  )
}

export function Design() {
  useEffect(() => { document.title = 'Design system | Trill' }, [])
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet">
        <Header start={nav} end={navEnd} cta={{ href: '/', label: 'Visit the site' }} />
        <main id="main" tabIndex={-1} className="wrap ds-end">
          <div className="ds-intro">
            <h1>This is how Trill looks, moves and speaks.</h1>
            <p className="lede">Every page is built from the parts below. The values on this page are read from the live tokens, so what you see is what the product uses.</p>
          </div>

          <Section id="colour" title="Colour is calm around the words and bright around the pictures."
            lede="White and ink do most of the work. Each ratio is the measured contrast, and normal text needs at least 4.5 to 1.">
            {colours.map(({ group, items }) => (
              <div key={group}>
                <h3>{group}</h3>
                <ul className="swatches">
                  {items.map(([name, role, against, label]) => (
                    <li className="swatch" key={name}>
                      <div className="swatch__fill" style={{ background: `var(--color-${name})` }} />
                      <strong>{name}</strong>
                      <p>{token(`--color-${name}`).toUpperCase()}</p>
                      {against && <p>{contrast(token(`--color-${name}`), token(`--color-${against}`))} to 1 {label}</p>}
                      <p>{role}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Section>

          <Section id="type" title="One typeface does everything."
            lede="Onest is friendly and easy to read. We use the regular and medium weights only, and size does the rest.">
            <ul className="ds-rows">
              {type.map(([name, size, lh, ls, sample]) => (
                <li key={name}>
                  <div><strong style={{ fontWeight: 500 }}>{name}</strong><p className="ds-meta">Line height is {lh} and tracking is {ls}.</p></div>
                  <p style={{ fontSize: `var(${size})`, lineHeight: lh, letterSpacing: ls, fontWeight: size.includes('body') ? 400 : 500 }}>{sample}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="space" title="Space comes from a 4-pixel scale."
            lede="The gap between two groups is always at least twice the gap inside them. Corners are generous, and controls are fully round.">
            <ul className="ds-rows">
              {[1, 2, 3, 4, 6, 8, 12, 16, 24].map((n) => (
                <li key={n}><span>{token(`--space-${n}`)}</span><div className="ds-bar" style={{ width: `var(--space-${n})` }} /></li>
              ))}
            </ul>
            <h3>Each corner size has one job.</h3>
            <div className="ds-inline">
              {[['sm', 'Badges'], ['lg', 'Fields'], ['media', 'Pictures in cards'], ['card', 'Cards'], ['panel', 'Panels'], ['full', 'Controls']].map(([r, use]) => (
                <div className="ds-shape" key={r}><span style={{ borderRadius: `var(--radius-${r})` }} />{use}, {r === 'full' ? 'round' : token(`--radius-${r}`)}</div>
              ))}
            </div>
          </Section>

          <Section id="components" title="The components are ready to use."
            lede="Try them with a mouse, a finger or the Tab key. Each one has its hover, focus and pressed states.">
            <h3>Buttons say what will happen.</h3>
            <div className="ds-inline">
              <SplitCta href="#components">Try a word</SplitCta>
              <button type="button" className="btn btn--primary">Save the word list</button>
              <button type="button" className="btn btn--secondary">Share the link</button>
              <button type="button" className="round-btn" aria-label="Go back"><Arrow dir="left" /></button>
              <button type="button" className="round-btn round-btn--primary" aria-label="Open"><Arrow /></button>
              <button type="button" className="round-btn round-btn--orange" aria-label="Open the highlighted item"><Arrow /></button>
            </div>
            <div className="ds-inline" style={{ marginBlockStart: 16 }}>
              <button type="button" className="btn btn--primary" aria-disabled="true" aria-describedby="why">Start the session</button>
              <p className="ds-meta" id="why">This button is unavailable until a word list has been added.</p>
            </div>
            <h3>Tags describe, and badges report a status in words.</h3>
            <div className="ds-inline">
              <span className="tag">Made for ages 4 to 10</span>
              <span className="badge badge--success">Practised today</span>
              <span className="badge badge--warning">Heard “tea”</span>
              <span className="badge board__unclear">Unclear</span>
              <span style={{ fontSize: '1.5rem' }} className="highlight">carry on at home</span>
            </div>
            <h3>Fields keep their label in view.</h3>
            <div className="field" style={{ maxWidth: 400 }}>
              <label htmlFor="nickname">What should we call this child?</label>
              <input id="nickname" autoComplete="off" aria-describedby="nickname-help" />
              <small id="nickname-help">Please use a first name or a nickname only.</small>
            </div>
            <h3>Picture tiles speak their word when you choose them.</h3>
            <div className="ds-grid ds-tiles">{sounds.slice(0, 4).map((s) => <SoundTile key={s.id} item={s} />)}</div>
            <h3>Step cards explain one idea each, and only one is filled.</h3>
            <div className="ds-grid ds-grid--3">{steps.map((s) => <StepCard key={s.title} {...s} href="#components" />)}</div>
            <h3>The word pair shows how scoring works.</h3>
            <div className="section--tint" style={{ margin: 0, padding: 'clamp(12px, 3vw, 32px)', borderRadius: 'var(--radius-card)' }}><PairGame /></div>
            <h3>The board gives the therapist one child at a glance.</h3>
            <div style={{ maxWidth: 640 }}><Board /></div>
          </Section>

          <Section id="motion" title="Pictures move when you touch them, and words stay still."
            lede="Nothing loops by itself. All movement stops when a visitor has asked their device to reduce motion.">
            <div className="ds-inline" style={{ fontSize: '4.5rem', marginBlockEnd: 40 }}>
              <Bird />
              <p style={{ fontSize: '1rem', maxWidth: '36ch' }}>The bird leans towards the pointer. Tap it to hear a trill.</p>
              <Sparkle size={40} />
            </div>
            <ul className="ds-rows">
              <MotionRow name="Press" use="Buttons shrink slightly when pressed." dur="--dur-press" ease="--ease-out" />
              <MotionRow name="Menu" use="The mobile menu opens from its button." dur="--dur-base" ease="--ease-out" />
              <MotionRow name="Follow" use="Picture layers drift with the pointer." dur="--dur-slow" ease="--ease-out" />
              <MotionRow name="Entrance" use="The hero settles once when the page opens." dur="--dur-hero" ease="--ease-out-expo" />
            </ul>
          </Section>

          <Section id="writing" title="We write in plain, complete sentences."
            lede="Parents read this while a child is waiting, so every sentence should be short, true and useful.">
            <ul className="ds-rows">
              {[
                ['We say what happened.', 'Trill heard “tea”, so the k sound came out as t.'],
                ['We are kind about mistakes.', 'We say that a sound slipped. We never say that a child failed.'],
                ['We do not make medical claims.', 'Trill supports practice. It does not diagnose, and it does not replace a therapist.'],
              ].map(([rule, example]) => <li key={rule}><strong style={{ fontWeight: 500 }}>{rule}</strong><p>{example}</p></li>)}
            </ul>
          </Section>
        </main>
      </div>
    </div>
  )
}
