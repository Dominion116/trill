import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bird, Sparkle, SplitCta, vars } from '../components/ui'
import { canSpeak, speak, trill } from '../sound'
import { useRecorder } from '../practice/recorder'
import { score, type Label } from '../practice/score'
import { findSession } from '../practice/store'
import { tips, type Session, type Word } from '../practice/words'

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

function Shell({ children, top }: { children: ReactNode; top?: ReactNode }) {
  return (
    <div className="frame practice">
      <div className="sheet practice__sheet">
        <header className="practice__top wrap">
          <a className="logo" href="/" aria-label="Trill home page">Trill</a>
          {top}
        </header>
        <main className="wrap practice__main">{children}</main>
        <p className="practice__preview wrap">This is a preview. Your voice is not saved or sent anywhere, and the scores are set in advance.</p>
      </div>
    </div>
  )
}

type Phase = 'ready' | 'listening' | 'checking' | Label | 'silent' | 'failed'

function feedback(phase: Phase, w: Word, last: boolean): { title: string; text: string } {
  const again = last ? 'You tried hard, so let’s go to the next word.' : 'Have one more try.'
  switch (phase) {
    case 'ready': return { title: `Say “${w.word}”.`, text: 'Tap the microphone, then say the word.' }
    case 'listening': return { title: 'Trill is listening.', text: 'Say the word now.' }
    case 'checking': return { title: 'Trill is thinking.', text: 'This only takes a moment.' }
    case 'correct': return { title: 'You earned a star.', text: `That was a clear “${w.word}”.` }
    case 'slip': return { title: `That sounded like “${w.pair}”.`, text: `${tips[w.sound]} ${again}` }
    case 'other': return { title: 'That sounded like a different word.', text: `The picture shows “${w.word}”. ${again}` }
    case 'unclear': return { title: 'That was hard to hear.', text: `Say it a little louder and slower. ${again}` }
    case 'silent': return { title: 'Trill did not hear a word.', text: 'Move a little closer, then try again.' }
    case 'failed': return { title: 'Trill could not check that word.', text: 'Ask a grown-up to check the internet, then try again.' }
  }
}

function Game({ session, code }: { session: Session; code: string }) {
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
  useEffect(() => () => { run.current++; if (canSpeak) speechSynthesis.cancel() }, [])

  const listen = async () => {
    if (phase === 'listening') return mic.stop()
    const id = ++run.current
    const now = missed ? attempt + 1 : attempt
    if (canSpeak) speechSynthesis.cancel()
    setAttempt(now)
    setPhase('listening')
    let next: Phase
    try {
      const clip = await mic.record()
      if (id !== run.current) return
      if (clip) setPhase('checking')
      next = clip ? await score(clip, word, index, now) : 'silent'
    } catch { next = 'failed' }
    if (id !== run.current) return
    setPhase(next)
    if (next === 'correct') trill()
    else { const f = feedback(next, word, now >= 1); speak(`${f.title} ${f.text}`) }
  }

  const advance = () => {
    if (canSpeak) speechSynthesis.cancel()
    setStars([...stars, phase === 'correct'])
    setAttempt(0)
    setPhase('ready')
    if (index + 1 < words.length) return setIndex(index + 1)
    setStage('done')
    mic.close()
    trill()
  }

  if (stage === 'done') {
    const days = session.days + 1
    return (
      <Shell>
        <div className="notice finish">
          <Sparkle size={44} at={{ insetInlineStart: '4%', insetBlockStart: '8%' }} />
          <Sparkle size={30} at={{ insetInlineEnd: '6%', insetBlockStart: '22%' }} />
          <div className="finish__bird"><Bird /></div>
          <h1 className="section-title" tabIndex={-1} ref={(el) => el?.focus()}>
            {session.name ? `Well done, ${session.name}.` : 'Well done.'} You earned {total} {total === 1 ? 'star' : 'stars'}.
          </h1>
          <ul className="stars stars--big" aria-hidden="true">
            {stars.map((s, i) => <li key={i} className={s ? 'is-star' : 'is-tried'} style={vars({ '--i': i })}>{s && <img src="/art/star.webp" alt="" />}</li>)}
          </ul>
          <p className="lede">
            You finished {words.length === 1 ? 'your word' : `all ${words.length} words`}.{session.days > 0 && ` You have now practised ${days} days in a row.`}
          </p>
          <SplitCta href="/">Finish for today</SplitCta>
          <button type="button" className="btn btn--secondary" onClick={() => location.reload()}>Practise again</button>
          {session.name && <a className="finish__week" href={`/app/parent/${code}`}>Grown-ups can see how the week went</a>}
        </div>
      </Shell>
    )
  }

  if (stage === 'check' || mic.state !== 'on') {
    const start = () => { setPhase('ready'); setStage('play'); speak(words[index].word) }
    const problem = {
      blocked: ['Trill cannot use the microphone.', 'Ask a grown-up to allow the microphone for this page in the browser settings, then try again.'],
      missing: ['Trill cannot find a microphone.', 'Connect a microphone or close other apps that are using it, then try again.'],
      unsupported: ['This browser cannot record sound.', 'Please open this link in an up-to-date version of Chrome, Edge, Firefox or Safari.'],
    }[mic.state as string]
    if (problem) return (
      <Shell>
        <Notice art="mic" title={problem[0]}>
          <p className="lede" role="alert">{problem[1]}</p>
          {mic.state !== 'unsupported' && <button type="button" className="btn btn--primary" onClick={mic.open}>Try the microphone again</button>}
        </Notice>
      </Shell>
    )
    const on = mic.state === 'on'
    return (
      <Shell>
        <Notice art={on && mic.heard ? 'star' : 'bird'} title={
          !on ? (session.name ? `Hello, ${session.name}. It is time to practise.` : 'Hello. It is time to practise.')
            : mic.heard ? 'Trill can hear you.' : 'Say hello to Trill.'}>
          <p className="lede" role="status">
            {!on ? `Today you will say ${words.length} ${words.length === 1 ? 'word' : 'words'}. Trill needs the microphone to listen.`
              : mic.heard ? 'The microphone is working, so you are ready to start.' : 'The bar will move when Trill hears your voice.'}
          </p>
          {on && <div className="meter" ref={level} aria-hidden="true"><span /></div>}
          {!on
            ? <button type="button" className="btn btn--primary btn--big" disabled={mic.state === 'asking'} onClick={mic.open}>
                {mic.state === 'asking' ? 'Waiting for permission' : 'Turn on the microphone'}
              </button>
            : <button type="button" className={`btn btn--big ${mic.heard ? 'btn--primary' : 'btn--secondary'}`} onClick={start}>
                {mic.heard ? 'Start the first word' : 'Start without checking'}
              </button>}
        </Notice>
      </Shell>
    )
  }

  const busy = phase === 'checking'
  return (
    <Shell top={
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
            {phase === 'correct' && inARow >= 3 && <p><span className="tag">That is {inARow} clear words in a row.</span></p>}
          </div>
          <div className="play__actions">
            {settled ? (
              <button ref={action} type="button" className="btn btn--primary btn--big" onClick={advance}>
                {index + 1 < words.length ? 'Go to the next word' : 'See your stars'}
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
              <button type="button" className="btn btn--secondary" onClick={() => speak(word.word)}>Hear the word</button>
            )}
          </div>
        </div>
      </div>
      {words[index + 1]?.art && <link rel="preload" as="image" href={`/art/${words[index + 1].art}.webp`} />}
      <dialog ref={dialog} className="dialog" aria-labelledby="stop-title">
        <h2 id="stop-title">Do you want to stop now?</h2>
        <p>You have said {all.length} of {words.length} words. You will start from the first word next time.</p>
        <div className="dialog__actions">
          <button type="button" className="btn btn--primary" onClick={() => dialog.current?.close()}>Keep practising</button>
          <a className="btn btn--secondary" href="/">Stop for today</a>
        </div>
      </dialog>
    </Shell>
  )
}

export function Practice({ code }: { code: string }) {
  useEffect(() => { document.title = 'Practice | Trill' }, [])
  const session = findSession(code)
  if (new URLSearchParams(location.search).get('state') === 'waking') return (
    <Shell>
      <div className="notice" role="status">
        <img className="is-waking" src="/art/bird.webp" alt="" width="256" height="256" />
        <h1 className="section-title">Trill is waking up.</h1>
        <p className="lede">This can take up to a minute the first time each day. The words will appear here.</p>
      </div>
    </Shell>
  )
  if (!session) return (
    <Shell>
      <Notice art="key" title="This practice link does not work.">
        <p className="lede">Check that the whole link was copied, or ask your therapist to send a new one.</p>
        <SplitCta href="/">Go to the home page</SplitCta>
      </Notice>
    </Shell>
  )
  if (!session.words.length) return (
    <Shell>
      <Notice art="clipboard" title={`There are no words for ${session.name} yet.`}>
        <p className="lede">Your therapist is still choosing them. This link will work as soon as the list is ready.</p>
        <button type="button" className="btn btn--primary" onClick={() => location.reload()}>Check again</button>
      </Notice>
    </Shell>
  )
  return <Game session={session} code={code} />
}
