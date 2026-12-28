import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bird, Sparkle, SplitCta, vars } from '../components/ui'
import { api, zone } from '../practice/api'
import { count, ending, feedback, greeting, HELP, lineFor, needsWord, type Line, type Phase } from '../practice/feedback'
import { useRecorder } from '../practice/recorder'
import { openDemo, useLoaded } from '../practice/store'
import type { Label, Session } from '../practice/words'
import { canSpeak, hush, prepare, say, speak, trill, TRILL_MS, wakeSound } from '../sound'

const fills = ['orange', 'sky', 'pink', 'lilac']

function MicIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" />
    </svg>
  )
}

/** A full-screen message with a picture: used for welcome, errors and empty states. */
function Notice({ art, title, children }: { art: string; title: string; children: ReactNode }) {
  return (
    <div className="notice">
      <img src={`/art/${art}.webp`} alt="" width="256" height="256" />
      <h1 className="section-title">{title}</h1>
      {children}
    </div>
  )
}

function Shell({ children, top, note }: { children: ReactNode; top?: ReactNode; note?: string }) {
  return (
    <div className="frame practice">
      <div className="sheet practice__sheet">
        <header className="practice__top wrap">
          <a className="logo" href="/" aria-label="Trill home page">Trill</a>
          {top}
        </header>
        <main className="wrap practice__main">{children}</main>
        {note && <p className="practice__preview wrap">{note}</p>}
      </div>
    </div>
  )
}

const privacy = (s: Session) =>
  `For grown-ups: Trill sends each recording to Deepgram to be scored. A try that goes wrong is kept for ${s.demo ? 'an hour in this demo' : 'the therapist for up to 30 days'}, and clear tries are not kept.`

function Game({ session, board }: { session: Session; board: boolean }) {
  const { code } = session
  const note = privacy(session)
  const [practiceRun] = useState(() => crypto.randomUUID())
  const { words } = session
  const [stage, setStage] = useState<'check' | 'play' | 'done'>('check')
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const [stars, setStars] = useState<boolean[]>([])
  const level = useRef<HTMLDivElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const run = useRef(0)
  const mic = useRecorder(useCallback((v: number) => level.current?.style.setProperty('--level', v.toFixed(2)), []))

  const word = words[index]
  const missed = phase === 'slip' || phase === 'other' || phase === 'unclear'
  const last = attempt >= 1
  const { title, text } = feedback(phase, word, last)
  const settled = phase === 'correct' || (missed && last)
  const all = phase === 'correct' ? [...stars, true] : stars
  const total = all.filter(Boolean).length
  const inARow = all.length - (all.lastIndexOf(false) + 1)

  useEffect(() => {
    if (phase !== 'ready' && phase !== 'listening' && phase !== 'checking') action.current?.focus()
  }, [phase])
  useEffect(() => () => { run.current++; hush() }, [])

  const lineUrl = (line: Line, w = word, last = false, stars = 0) =>
    `/api/session/${code}/say?${new URLSearchParams({ line, ...(needsWord(line) && { word: w.word }), ...(last && { last: '1' }), ...(stars && { stars: String(stars) }) })}`
  const tell = (line: Line, { w = word, last = false, stars = 0, delay = 0 } = {}) =>
    void say(lineUrl(line, w, last, stars), lineFor(line, { word: w, last, stars, words: words.length }), delay)

  // Each line takes a few seconds to make the first time, so the lines for this word are fetched while the child is busy.
  useEffect(() => {
    const next = words[index + 1]
    prepare([
      ...(index ? [] : [lineUrl('hello'), lineUrl('check'), lineUrl('heard'), lineUrl('ready'), lineUrl('help'), lineUrl('failed'), lineUrl('silent'), lineUrl('unclear'), lineUrl('unclear', word, true), lineUrl('word')]),
      lineUrl('correct'), lineUrl('slip'), lineUrl('other'), lineUrl('slip', word, true), lineUrl('other', word, true),
      ...(next ? [lineUrl('word', next)] : [lineUrl('done', word, false, total), lineUrl('done', word, false, total + 1)]),
    ])
  }, [index])

  // Many children cannot read yet, so the screens before the first word are spoken too.
  const checking = stage === 'check' && mic.state === 'on'
  const stuck = mic.state === 'blocked' || mic.state === 'missing' || mic.state === 'unsupported'
  useEffect(() => {
    if (!checking && !stuck) return
    tell(stuck ? 'help' : mic.heard ? 'heard' : 'check')
  }, [checking, stuck, mic.heard])

  const listen = async () => {
    if (phase === 'listening') return mic.stop()
    const id = ++run.current
    const now = missed ? attempt + 1 : attempt
    hush()
    wakeSound()
    setAttempt(now)
    setPhase('listening')
    let next: Label | 'silent' | 'failed'
    try {
      const clip = await mic.record()
      if (id !== run.current) return
      if (clip) setPhase('checking')
      next = clip
        ? (await api<{ label: Label }>(`/session/${code}/try?${new URLSearchParams({ word: word.word, run: practiceRun })}`, 'POST', clip)).label
        : 'silent'
    } catch { next = 'failed' }
    if (id !== run.current) return
    setPhase(next)
    if (next === 'correct') trill()
    tell(next, { last: (next === 'slip' || next === 'other' || next === 'unclear') && now >= 1, delay: next === 'correct' ? TRILL_MS : 0 })
  }

  const advance = () => {
    hush()
    setStars([...stars, phase === 'correct'])
    setAttempt(0)
    setPhase('ready')
    if (index + 1 < words.length) {
      tell('word', { w: words[index + 1] })
      return setIndex(index + 1)
    }
    setStage('done')
    mic.close()
    trill()
    tell('done', { stars: total, delay: TRILL_MS })
  }

  if (stage === 'done') {
    const days = session.days + 1
    const end = ending(session.name, total, words.length)
    return (
      <Shell note={note}>
        <div className="notice finish">
          <Sparkle size={44} at={{ insetInlineStart: '4%', insetBlockStart: '8%' }} />
          <Sparkle size={30} at={{ insetInlineEnd: '6%', insetBlockStart: '3%' }} />
          <div className="finish__bird"><Bird /></div>
          <h1 className="section-title" tabIndex={-1} ref={(el) => el?.focus()}>{end.title}</h1>
          <ul className="stars stars--big" aria-hidden="true">
            {stars.map((s, i) => <li key={i} className={s ? 'is-star' : 'is-tried'} style={vars({ '--i': i })}>{s && <img src="/art/star.webp" alt="" />}</li>)}
          </ul>
          <p className="lede">
            {end.text}{session.days > 0 && ` You have played ${days} days in a row!`}
          </p>
          <SplitCta href="/">I am done</SplitCta>
          <button type="button" className="btn btn--secondary" onClick={() => location.reload()}>Play again</button>
          {(board || session.name) && (
            <div className="finish__adults">
              <p>For grown-ups</p>
              {session.name && <a className="finish__week" href={`/app/parent/${code}`}>See how the week went</a>}
              {board && <a className="finish__week" href="/app/therapist">See what a therapist sees after this session</a>}
            </div>
          )}
        </div>
      </Shell>
    )
  }

  if (stage === 'check' || mic.state !== 'on') {
    const start = () => {
      setPhase('ready')
      setStage('play')
      wakeSound()
      tell('ready')
    }
    const hello = greeting(session.name, words.length)
    const problem = {
      blocked: 'Trill cannot use the microphone. Allow the microphone for this page in the browser settings, then try again.',
      missing: 'Trill cannot find a microphone. Connect one, or close other apps that are using it, then try again.',
      unsupported: 'This browser cannot record sound. Open this link in an up-to-date version of Chrome, Edge, Firefox or Safari.',
    }[mic.state as string]
    if (problem) return (
      <Shell note={note}>
        <Notice art="mic" title={HELP}>
          <p className="lede" role="alert">{problem}</p>
          {mic.state !== 'unsupported' && <button type="button" className="btn btn--primary" onClick={mic.open}>Try the microphone again</button>}
        </Notice>
      </Shell>
    )
    const on = mic.state === 'on'
    return (
      <Shell note={note}>
        {word.art && <link rel="preload" as="image" href={`/art/${word.art}.webp`} />}
        <Notice art={on && mic.heard ? 'star' : 'bird'} title={
          !on ? hello.title : mic.heard ? 'I can hear you!' : 'Say hello to me.'}>
          <p className="lede" role="status">
            {!on ? hello.text : mic.heard ? 'You are ready to play.' : 'Watch the bar move.'}
          </p>
          {on && <div className="meter" ref={level} aria-hidden="true"><span /></div>}
          {!on
            ? <button type="button" className="btn btn--primary btn--big" disabled={mic.state === 'asking'} onClick={() => { hush(); wakeSound(); speak(' '); void mic.open() }}>
                {mic.state === 'asking' ? 'Please tap “Allow”' : 'Let’s go'}
              </button>
            : <button type="button" className={`btn btn--big ${mic.heard ? 'btn--primary' : 'btn--secondary'}`} onClick={start}>
                {mic.heard ? 'Start' : 'Skip this'}
              </button>}
          {!on && canSpeak && <button type="button" className="btn btn--secondary" onClick={() => { wakeSound(); tell('hello') }}>Hear this</button>}
        </Notice>
      </Shell>
    )
  }

  const busy = phase === 'checking'
  return (
    <Shell note={note} top={
      <>
        <p className="practice__count">Word {index + 1} of {words.length}</p>
        <button type="button" className="btn btn--outline" onClick={() => dialog.current?.showModal()}>Stop</button>
      </>
    }>
      <h1 className="sr-only">Practise {session.focus}</h1>
      <ul className="stars" aria-label={`You have ${total} ${total === 1 ? 'star' : 'stars'} so far.`}>
        {words.map((w, i) => (
          <li key={w.word} aria-hidden="true" className={all[i] ? 'is-star' : i < all.length ? 'is-tried' : i === index ? 'is-now' : ''}>
            {all[i] && <img src="/art/star.webp" alt="" />}
          </li>
        ))}
      </ul>
      <div className="play">
        <div className="play__card" key={word.word} style={vars({ '--fill': `var(--color-${fills[index % fills.length]})` })}>
          {word.art && <img className="play__art" src={`/art/${word.art}.webp`} alt="" width="256" height="256" />}
          <p className="play__word">{word.word}</p>
          {phase === 'correct' && <img className="play__star" src="/art/star.webp" alt="" width="256" height="256" />}
        </div>
        <div className="play__side">
          <div className="play__say" role="status">
            <h2>{title}</h2>
            <p>{text}</p>
            {phase === 'correct' && inARow >= 3 && <p><span className="tag">That is {inARow} in a row!</span></p>}
          </div>
          <div className="play__actions">
            {settled ? (
              <button ref={action} type="button" className="btn btn--primary btn--big" onClick={advance}>
                {index + 1 < words.length ? 'Next word' : 'See my stars'}
              </button>
            ) : (
              <div className={`mic ${phase === 'listening' ? 'is-listening' : ''}`} ref={level}>
                <button ref={action} type="button" className="mic__button" onClick={listen} aria-disabled={busy} disabled={busy}
                  aria-label={phase === 'listening' ? 'Stop recording' : phase === 'ready' ? `Record yourself saying “${word.word}”` : 'Try the word again'}>
                  {phase === 'listening' ? <span className="mic__stop" /> : <MicIcon />}
                </button>
              </div>
            )}
            {canSpeak && phase !== 'listening' && !busy && (
              <button type="button" className="btn btn--secondary" onClick={() => { wakeSound(); tell('word') }}>Hear the word</button>
            )}
          </div>
        </div>
      </div>
      {words[index + 1]?.art && <link rel="preload" as="image" href={`/art/${words[index + 1].art}.webp`} />}
      <dialog ref={dialog} className="dialog" aria-labelledby="stop-title">
        <h2 id="stop-title">Do you want to stop?</h2>
        <p>You said {count(all.length, 'word')}. Next time, you will start again.</p>
        <div className="dialog__actions">
          <button type="button" className="btn btn--primary" onClick={() => dialog.current?.close()}>Keep playing</button>
          <a className="btn btn--secondary" href="/">Stop</a>
        </div>
      </dialog>
    </Shell>
  )
}

type Opened = { session: Session; board: boolean }
async function open(code: string): Promise<Opened> {
  // The public "try" link leads to the guest in the visitor's own copy of the sample practice.
  const demo = code === 'try' ? await openDemo('session') : undefined
  const session = await api<Session>(`/session/${demo?.guest ?? code}?zone=${encodeURIComponent(zone)}`)
  return { session, board: !!demo?.board }
}

export function Practice({ code }: { code: string }) {
  const [opened, again] = useLoaded(() => open(code))
  if (opened === 'loading') return (
    <Shell>
      <div className="notice is-late" role="status">
        <img className="is-waking" src="/art/bird.webp" alt="" width="256" height="256" />
        <h1 className="section-title">Trill is waking up.</h1>
        <p className="lede">Please wait. It can take one minute.</p>
      </div>
    </Shell>
  )
  if (opened === 'error') return (
    <Shell>
      <Notice art="cloud" title={HELP}>
        <p className="lede" role="alert">Trill could not open this session. Check the internet connection, then try again.</p>
        <button type="button" className="btn btn--primary" onClick={again}>Try again</button>
      </Notice>
    </Shell>
  )
  if (opened === 'missing') return (
    <Shell>
      <Notice art="key" title={HELP}>
        <p className="lede">This practice link does not work. Check that the whole link was copied, or ask your therapist to send a new one.</p>
        <SplitCta href="/">Go to the home page</SplitCta>
      </Notice>
    </Shell>
  )
  const { session, board } = opened
  if (!session.words.length) return (
    <Shell>
      <Notice art="clipboard" title="Your words are not ready yet.">
        <p className="lede">For grown-ups: the therapist is still choosing the words. This link will work as soon as the list is ready.</p>
        <button type="button" className="btn btn--primary" onClick={again}>Check again</button>
      </Notice>
    </Shell>
  )
  return <Game session={session} board={board} />
}
