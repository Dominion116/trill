import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AppHeader, count, Dialog, HeardToast, heardMessage, lastPractised, plural, ShareDialog, Tries, type Heard } from '../components/caseload'
import { Arrow, SplitCta } from '../components/ui'
import { WeekChart } from '../components/WeekChart'
import { fileReport, nextPosition, reload, removeChild, review, setNote, setTarget, setWords, usePractice, type Child as ChildData } from '../practice/store'
import { builtIn, LIMIT, MIX, positions, soundNames } from '../practice/words'

function Target({ child }: { child: ChildData }) {
  const mixed = child.sound === MIX
  const next = mixed ? undefined : nextPosition(child.position)
  return (
    <section className="panel card-block" aria-labelledby="target-title">
      <h2 id="target-title">{child.name} is practising {child.focus}.</h2>
      <fieldset className="choices">
        <legend>Sound</legend>
        {soundNames.map((s) => (
          <label key={s}><input type="radio" name="sound" checked={s === child.sound} onChange={() => setTarget(child.code, s, child.position)} /><span>{s}</span></label>
        ))}
      </fieldset>
      <fieldset className="choices">
        <legend>Place in the word</legend>
        {positions.map((p) => (
          <label key={p}><input type="radio" name="position" checked={!mixed && p === child.position} disabled={mixed} onChange={() => setTarget(child.code, child.sound, p)} /><span>{p.charAt(0).toUpperCase() + p.slice(1)}</span></label>
        ))}
      </fieldset>
      <div className="next-step">
        <p>{mixed ? 'This list covers several sounds. Choose one above to practise it by itself.' : next
          ? `The next step is ${child.sound} ${next} of words. You decide when ${child.name} is ready.`
          : `${child.name} has reached the last place in the word. You can choose a new sound above.`}</p>
        {next && <button type="button" className="btn btn--primary" onClick={() => setTarget(child.code, child.sound, next)}>Move to the next step</button>}
      </div>
    </section>
  )
}

function WordList({ child }: { child: ChildData }) {
  const word = useRef<HTMLInputElement>(null)
  const pair = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<{ on: 'word' | 'pair'; text: string } | null>(null)
  const [status, setStatus] = useState('')
  const { words } = child
  const standard = builtIn(child.sound, child.position)
  const changed = JSON.stringify(standard) !== JSON.stringify(words)
  const full = words.length >= LIMIT

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const w = word.current!.value.trim(), p = pair.current!.value.trim()
    const problem = !w ? { on: 'word' as const, text: 'Enter the word that the child should say.' }
      : words.some((x) => x.word.toLowerCase() === w.toLowerCase()) ? { on: 'word' as const, text: `“${w}” is already on the list.` }
      : !p ? { on: 'pair' as const, text: 'Enter the word that a slip would sound like.' }
      : p.toLowerCase() === w.toLowerCase() ? { on: 'pair' as const, text: 'The two words must be different.' } : null
    setError(problem)
    if (problem) return (problem.on === 'word' ? word : pair).current!.focus()
    const known = standard.find((x) => x.word === w.toLowerCase())
    setWords(child, [...words, { sound: child.sound, word: w, pair: p, art: known?.art }])
    setStatus(`“${w}” has been added.`)
    word.current!.value = pair.current!.value = ''
    word.current!.focus()
  }

  return (
    <section className="card-block" aria-labelledby="words-title">
      <div className="block-head">
        <h2 id="words-title">{words.length
          ? `${child.name} will say ${words.length === 1 ? 'one word' : `${count(words.length).toLowerCase()} words`}.`
          : 'This list has no words yet.'}</h2>
        {changed && standard.length > 0 && <button type="button" className="text-btn" onClick={() => { setWords(child, standard); setStatus('The built-in list is back.') }}>Go back to the built-in list</button>}
      </div>
      <p className="muted">Each word is paired with the word that a slip would sound like. {!standard.length && 'Trill has no built-in pairs for this sound and place, so please add your own.'}</p>
      {words.length > 0 && (
        <ul className="word-list">
          {words.map((w) => (
            <li key={w.word}>
              {w.art ? <img src={`/art/${w.art}.webp`} alt="" width="256" height="256" /> : <span className="word-list__blank" aria-hidden="true">{w.word.charAt(0)}</span>}
              <p><strong>{w.word}</strong><small>A slip sounds like “{w.pair}”.</small></p>
              <button type="button" className="icon-btn" aria-label={`Remove “${w.word}”`} onClick={() => { setWords(child, words.filter((x) => x !== w)); setStatus(`“${w.word}” has been removed.`) }}>
                <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" /></svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">{status}</p>
      {full ? <p className="muted">The list is full, because a session has ten words. Remove one to add another.</p> : (
        <form className="add-word" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="new-word">Word to say</label>
            <input ref={word} id="new-word" maxLength={20} autoComplete="off" autoCapitalize="none" aria-invalid={error?.on === 'word'} aria-describedby={error?.on === 'word' ? 'word-error' : undefined} onChange={() => error && setError(null)} />
          </div>
          <div className="field">
            <label htmlFor="new-pair">What a slip sounds like</label>
            <input ref={pair} id="new-pair" maxLength={20} autoComplete="off" autoCapitalize="none" aria-invalid={error?.on === 'pair'} aria-describedby={error?.on === 'pair' ? 'word-error' : undefined} onChange={() => error && setError(null)} />
          </div>
          <button type="submit" className="btn btn--secondary">Add this pair</button>
          {error ? <small className="field__error" id="word-error" role="alert">{error.text}</small>
            : <small className="muted">Words that you add are shown without a picture.</small>}
        </form>
      )}
    </section>
  )
}

function Report({ child, practice }: { child: ChildData; practice: { name: string; demo: boolean } }) {
  const { name } = child
  const n = child.flags.length
  const [filing, setFiling] = useState<'idle' | 'busy' | 'failed'>('idle')
  const file = async () => {
    setFiling('busy')
    try { await fileReport(child.code); setFiling('idle') } catch { setFiling('failed') }
  }
  return (
    <section className="card-block" aria-labelledby="report-title">
      <div className="block-head">
        <h2 id="report-title">This is {name}’s weekly report.</h2>
        <div className="report-actions">
          {child.canFile && <button type="button" className="btn btn--primary btn--small" onClick={file} disabled={filing === 'busy'}>{filing === 'busy' ? 'Filing the report' : child.filedAt ? 'File it in Box again' : 'File it in Box'}</button>}
          <button type="button" className="btn btn--secondary btn--small" onClick={() => print()}>Print or save as a PDF</button>
        </div>
      </div>
      <p className="muted">{!practice.demo ? 'Trill files this report in your practice’s Box folder every Sunday, and you can file it yourself at any time.'
        : child.canFile ? 'Filing sends this sample report to our own Box folder. In the demo, the filed copy leaves out the note.'
        : 'In the demo, only the reports for Ada, Tobi and Mia can be filed in Box.'}</p>
      <p className="report-status" role="status">
        {filing === 'failed' ? 'Trill could not file this report in Box. Please try again in a moment.'
          : child.filedAt && <>This report was last filed in Box on {new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short' }).format(child.filedAt)}. <a href={`/api/children/${child.code}/report`} target="_blank" rel="noreferrer">Open the filed copy<span className="sr-only"> in a new tab</span></a></>}
      </p>
      <article className="report">
        <header><p>{practice.name}</p><p>{practice.demo ? 'Sample report' : 'Weekly report'}</p></header>
        <h3>{name}’s week of practice</h3>
        <p>{name} practised on {count(child.days).toLowerCase()} of the last seven days. Of the {child.said} words that {name} said, {child.clear} were clear.</p>
        <WeekChart week={child.week} name={name} />
        <p>{name} is working on {child.focus}. {n
          ? `${count(n)} ${plural(n, 'try is', 'tries are')} waiting for the therapist to hear.`
          : 'The therapist has heard every flagged try.'}</p>
        <div className="field report__note">
          <label htmlFor="note">Therapist’s note</label>
          <textarea id="note" rows={3} maxLength={600} value={child.note} onChange={(e) => setNote(child.code, e.target.value)} />
          <p className="report__printed">{child.note}</p>
        </div>
        <footer>Trill supports practice at home. It does not diagnose, and it does not replace a therapist.</footer>
      </article>
    </section>
  )
}

function Remove({ child, practice }: { child: ChildData; practice: { demo: boolean } }) {
  const [busy, setBusy] = useState(false)
  const remove = async () => {
    setBusy(true)
    if (await removeChild(child.code)) return location.assign('/app/therapist')
    setBusy(false)
    ref.current?.close()
  }
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <section className="card-block remove" aria-labelledby="remove-title">
      <div>
        <h2 id="remove-title">You can remove {child.name} from Trill.</h2>
        <p className="muted">This deletes the scores, recordings, word lists and note. The shared links will stop working.</p>
      </div>
      <button type="button" className="btn btn--secondary" onClick={() => ref.current?.showModal()}>Remove {child.name}</button>
      <Dialog ref={ref} title={`Do you want to remove ${child.name}?`}>
        <p>Everything that Trill has saved about {child.name} will be deleted. You cannot undo this.</p>
        {!practice.demo && child.filedAt && <p>Reports that are already in Box stay there until you delete them in Box.</p>}
        <div className="dialog__actions">
          <button type="button" className="btn btn--danger" disabled={busy} onClick={remove}>Remove {child.name}</button>
          <button type="button" className="btn btn--secondary" onClick={() => ref.current?.close()}>Keep {child.name}</button>
        </div>
      </Dialog>
    </section>
  )
}

function Detail({ child, practice }: { child: ChildData; practice: { name: string; demo: boolean } }) {
  const [sharing, setSharing] = useState(false)
  const [heard, setHeard] = useState<Heard>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const n = child.flags.length
  useEffect(() => { document.title = `${child.name} | Trill` }, [child.name])
  return (
    <>
      <main id="main" tabIndex={-1} className="wrap child">
        <a className="back" href="/app/therapist"><Arrow dir="left" size={16} />Go back to all children</a>
        <div className="child__head">
          <div>
            <h1 className="section-title">{child.name}</h1>
            <p className="muted">{lastPractised(child)}.{practice.demo && (child.guest ? ' This is you, when you try a session.' : ' This is sample data.')}</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => setSharing(true)}>Share a link</button>
        </div>
        {child.said > 0 && (
          <section className="card-block" aria-labelledby="tries-title">
            <h2 id="tries-title" ref={heading} tabIndex={-1}>{n ? `${count(n)} ${plural(n, 'try needs', 'tries need')} your ear.` : `You have heard all of ${child.name}’s tries.`}</h2>
            {n > 0
              ? <Tries child={child} onReview={(f) => { void review(child.code, f.id); setHeard(heardMessage(child, f)); heading.current?.focus({ preventScroll: true }) }} />
              : <p className="muted">New ones will appear here after the next session.</p>}
          </section>
        )}
        <div className="child__plan">
          <Target child={child} />
          <WordList child={child} />
        </div>
        {child.said > 0 ? <Report child={child} practice={practice} /> : (
          <section className="blank card-block">
            <img src="/art/chart.webp" alt="" width="256" height="256" />
            <h2>There is no report for {child.name} yet.</h2>
            <p>The first one will appear after a practice session. Share the link to begin.</p>
          </section>
        )}
        <Remove child={child} practice={practice} />
      </main>
      <HeardToast heard={heard} onClose={() => setHeard(null)} />
      {sharing && <ShareDialog child={child} onClose={() => setSharing(false)} />}
    </>
  )
}

export function Child({ code }: { code: string }) {
  const { status, practice, children } = usePractice()
  const child = children.find((c) => c.code === code)
  useEffect(() => { if (status === 'out') location.replace('/app') }, [status])
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet app-sheet">
        <AppHeader />
        {child ? <Detail child={child} practice={practice} /> : status === 'loading' || status === 'out' ? (
          <main id="main" tabIndex={-1} className="wrap caseload"><div role="status" className="skeletons"><p>Trill is opening this child’s page.</p><span /><span /></div></main>
        ) : status === 'error' ? (
          <main id="main" tabIndex={-1} className="wrap blank app-missing" role="alert">
            <img src="/art/cloud.webp" alt="" width="256" height="256" />
            <h1 className="section-title">Trill could not open this page.</h1>
            <p className="lede">Check your internet connection, then try again. Nothing has been lost.</p>
            <button type="button" className="btn btn--primary" onClick={reload}>Try again</button>
          </main>
        ) : (
          <main id="main" tabIndex={-1} className="wrap blank app-missing">
            <img src="/art/clipboard.webp" alt="" width="256" height="256" />
            <h1 className="section-title">This child is not on your caseload.</h1>
            <p className="lede">The address may be wrong, or the child may have been removed.</p>
            <SplitCta href="/app/therapist">See all children</SplitCta>
          </main>
        )}
      </div>
    </div>
  )
}
