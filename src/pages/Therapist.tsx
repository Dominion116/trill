import { useEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react'
import { SplitCta, vars } from '../components/ui'
import { addChild, isSignedIn, resetSample, review, signOut, undoReview, useCaseload, type Child, type Flag } from '../practice/store'
import { canSpeak, speak } from '../sound'

const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const count = (n: number) => words[n] ?? String(n)
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function lastPractised(c: Child) {
  if (c.lastDays === null) return 'Has not practised yet'
  if (c.lastDays === 0) return 'Practised today'
  if (c.lastDays === 1) return 'Practised yesterday'
  return `Last practised ${c.lastDays} days ago`
}
const quiet = (c: Child) => c.lastDays === null || c.lastDays > 3

const filters = [
  { id: 'all', label: 'Everyone', test: () => true, empty: '' },
  { id: 'review', label: 'Has tries to hear', test: (c: Child) => c.flags.length > 0, empty: 'You have heard every try. New ones will appear here after the next session.' },
  { id: 'quiet', label: 'Needs a reminder', test: quiet, empty: 'Everyone has practised in the last three days.' },
]

function Tries({ child, onReview }: { child: Child; onReview: (f: Flag) => void }) {
  return (
    <ul className="tries">
      {child.flags.map((f) => (
        <li key={f.id}>
          {canSpeak && (
            <button type="button" className="round-btn round-btn--primary board__play" onClick={() => speak(f.heard ?? f.target)}
              aria-label={`Play ${child.name}’s try at “${f.target}” from ${f.day}`}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.500 2.300v11.400c0 .6.700 1 1.200.6l8-5.700a.8.8 0 0 0 0-1.200l-8-5.700c-.5-.4-1.200 0-1.200.6Z" /></svg>
            </button>
          )}
          <p>{child.name} tried “{f.target}”.<small>{f.day}</small></p>
          {f.heard ? <span className="badge badge--warning">Heard “{f.heard}”</span> : <span className="badge board__unclear">Unclear</span>}
          <button type="button" className="btn btn--secondary btn--small" onClick={() => onReview(f)}
            aria-label={`Mark the try at “${f.target}” as heard and delete the recording`}>Mark as heard</button>
        </li>
      ))}
    </ul>
  )
}

function Row({ child, onShare, onReview }: { child: Child; onShare: () => void; onReview: (f: Flag) => void }) {
  const [open, setOpen] = useState(false)
  const n = child.flags.length
  const shown = open && n > 0
  const id = `tries-${child.code}`
  return (
    <li className="row">
      <div className="row__main">
        <div className="row__who">
          <h3>{child.name}</h3>
          <p>Practises {child.focus}</p>
        </div>
        <div className="row__when">
          <span className={`badge ${quiet(child) ? 'badge--warning' : 'badge--success'}`}>{lastPractised(child)}</span>
          <p>{child.days ? `${count(child.days)} of the last seven days` : 'Send the link to begin.'}</p>
        </div>
        <div className="row__score">
          {child.said > 0 ? (
            <>
              <p><strong>{child.clear}</strong> of {child.said} words were clear</p>
              <div className="bar" aria-hidden="true"><span style={vars({ '--part': child.clear / child.said })} /></div>
            </>
          ) : <p>There are no scores yet.</p>}
        </div>
        <div className="row__actions">
          {n > 0
            ? <button type="button" className="btn btn--primary btn--small" aria-expanded={shown} aria-controls={id} onClick={() => setOpen(!open)}>
                {shown ? 'Close the list' : `Hear ${n} ${plural(n, 'try', 'tries')}`}
              </button>
            : child.said > 0 && <span className="row__done">All tries are heard</span>}
          <button type="button" className="btn btn--secondary btn--small" onClick={onShare} aria-label={`Share ${child.name}’s practice link`}>Share link</button>
        </div>
      </div>
      {shown && <div id={id}><Tries child={child} onReview={onReview} /></div>}
    </li>
  )
}

function Dialog({ ref, title, onClose, children }: { ref: Ref<HTMLDialogElement>; title: string; onClose?: () => void; children: ReactNode }) {
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="dialog__body"><h2>{title}</h2>{children}</div>
    </dialog>
  )
}

function ShareDialog({ child, onClose }: { child: Child; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const link = `${location.origin}/app/practice/${child.code}`
  useEffect(() => { ref.current?.showModal() }, [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setNote('The link has been copied.') }
    catch { input.current?.select(); setNote('Your browser blocked copying. The link is selected, so you can copy it yourself.') }
  }
  return (
    <Dialog ref={ref} title={`Share ${child.name}’s practice link.`} onClose={onClose}>
      <p>Send this link to a parent. It opens {child.name}’s words, and nobody needs an account.</p>
      <div className="field dialog__field">
        <label htmlFor="share-link">Practice link</label>
        <input ref={input} id="share-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <small role="status">{note || 'Anyone who has this link can open the session.'}</small>
      </div>
      <div className="dialog__actions">
        <button type="button" className="btn btn--primary" onClick={copy}>Copy the link</button>
        <a className="btn btn--secondary" href={link} target="_blank" rel="noreferrer">Open the session<span className="sr-only"> in a new tab</span></a>
      </div>
      <button type="button" className="dialog__close" onClick={() => ref.current?.close()}>Close</button>
    </Dialog>
  )
}

function AddDialog({ taken, onClose, onAdded }: { taken: string[]; onClose: () => void; onAdded: (code: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  useEffect(() => { ref.current?.showModal(); name.current?.focus() }, [])
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const value = String(data.get('name')).trim()
    const problem = !value ? 'Enter a first name or a nickname.'
      : taken.includes(value.toLowerCase()) ? `You already have a child called ${value}. Choose a different nickname.` : ''
    setError(problem)
    if (problem) return name.current!.focus()
    const code = addChild(value, `${data.get('sound')} ${data.get('position')} of words`)
    ref.current?.close()
    onAdded(code)
  }
  return (
    <Dialog ref={ref} title="Add a child to your caseload." onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="field dialog__field">
          <label htmlFor="child-name">What should we call this child?</label>
          <input ref={name} id="child-name" name="name" maxLength={24} autoComplete="off" aria-invalid={!!error} aria-describedby="child-help"
            onChange={() => error && setError('')} />
          <small id="child-help" className={error ? 'field__error' : undefined} role={error ? 'alert' : undefined}>
            {error || 'Please use a first name or a nickname only.'}
          </small>
        </div>
        <fieldset className="choices">
          <legend>Which sound will they practise?</legend>
          {['s', 'r', 'k', 'f', 'l', 'th', 'sh'].map((s, i) => (
            <label key={s}><input type="radio" name="sound" value={s} defaultChecked={i === 0} /><span>{s}</span></label>
          ))}
        </fieldset>
        <fieldset className="choices">
          <legend>Where is the sound in the word?</legend>
          {[['at the start', 'Start'], ['in the middle', 'Middle'], ['at the end', 'End']].map(([v, label], i) => (
            <label key={v}><input type="radio" name="position" value={v} defaultChecked={i === 0} /><span>{label}</span></label>
          ))}
        </fieldset>
        <div className="dialog__actions">
          <button type="submit" className="btn btn--primary">Add this child</button>
          <button type="button" className="btn btn--secondary" onClick={() => ref.current?.close()}>Cancel</button>
        </div>
      </form>
    </Dialog>
  )
}

function Board() {
  const state = new URLSearchParams(location.search).get('state')
  const data = useCaseload()
  const children = state === 'empty' ? [] : data.children
  const [filter, setFilter] = useState(filters[0])
  const [share, setShare] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [undo, setUndo] = useState<{ id: string; text: string } | null>(null)
  const list = useRef<HTMLHeadingElement>(null)

  const waiting = children.filter((c) => c.flags.length)
  const visible = children.filter(filter.test)
  const shared = data.children.find((c) => c.code === share)
  const markHeard = (c: Child, f: Flag) => {
    review(f.id)
    setUndo({ id: f.id, text: `${c.name}’s try at “${f.target}” is marked as heard, and the recording is deleted.` })
    list.current?.focus({ preventScroll: true })
  }

  let body: ReactNode
  if (state === 'loading') body = (
    <div role="status" className="skeletons"><p>Trill is waking up and opening your caseload.</p><span /><span /><span /></div>
  )
  else if (state === 'error') body = (
    <div className="blank" role="alert">
      <img src="/art/cloud.webp" alt="" width="256" height="256" />
      <h2>Trill could not open your caseload.</h2>
      <p>Check your internet connection, then try again. Nothing has been lost.</p>
      <button type="button" className="btn btn--primary" onClick={() => location.assign('/app/therapist')}>Try again</button>
    </div>
  )
  else if (!children.length) body = (
    <div className="blank">
      <img src="/art/clipboard.webp" alt="" width="256" height="256" />
      <h2>You have not added a child yet.</h2>
      <p>Add a first name and a sound, and Trill will make a practice link for you to share.</p>
      <button type="button" className="btn btn--primary" onClick={() => setAdding(true)}>Add your first child</button>
    </div>
  )
  else body = (
    <>
      <div className="board-tools">
        <div className="board-tools__chips" role="group" aria-label="Choose which children to show">
          {filters.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={f.id === filter.id} onClick={() => setFilter(f)}>
              {f.label} <span className="chip__count">{children.filter(f.test).length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--outline" onClick={() => setAdding(true)}>Add a child</button>
      </div>
      {visible.length
        ? <ul className="rows">{visible.map((c) => <Row key={c.code} child={c} onShare={() => setShare(c.code)} onReview={(f) => markHeard(c, f)} />)}</ul>
        : <p className="rows__none">{filter.empty}</p>}
    </>
  )

  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet app-sheet">
        <header className="site-header">
          <div className="site-header__bar">
            <a className="logo" href="/" aria-label="Trill home page">Trill</a>
            <p className="app-practice">Songbird Speech Practice</p>
            <button type="button" className="btn btn--outline" onClick={() => { signOut(); location.assign('/app') }}>Sign out</button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="wrap caseload">
          <div className="caseload__head">
            <h1 className="section-title">
              {state === 'loading' || state === 'error' || !children.length ? 'This is your caseload.'
                : waiting.length ? `${count(waiting.length)} ${plural(waiting.length, 'child has', 'children have')} tries for you to hear.`
                : 'You have heard every try.'}
            </h1>
            <p className="caseload__note">
              This is a sample practice. The children and scores are made up{canSpeak && ', and your browser reads the tries aloud'}.
              {data.changed && !state && <> <button type="button" className="text-btn" onClick={() => { resetSample(); setUndo(null) }}>Reset the sample</button></>}
            </p>
          </div>
          <section aria-labelledby="list-title">
            <h2 id="list-title" className="sr-only" tabIndex={-1} ref={list}>Children</h2>
            {body}
          </section>
          <section className="try-self" aria-labelledby="self-title">
            <img src="/art/mic.webp" alt="" width="256" height="256" />
            <div>
              <h2 id="self-title">You can try a session yourself.</h2>
              <p>Say ten words into your microphone and see what a child sees.</p>
            </div>
            <SplitCta href="/app/practice/try">Try a session</SplitCta>
          </section>
        </main>
      </div>
      <div className="toast-region" role="status">
        {undo && (
          <div className="toast">
            <p>{undo.text}</p>
            <button type="button" onClick={() => { undoReview(undo.id); setUndo(null) }}>Undo</button>
            <button type="button" onClick={() => setUndo(null)} aria-label="Close this message">
              <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" /></svg>
            </button>
          </div>
        )}
      </div>
      {shared && <ShareDialog child={shared} onClose={() => setShare(null)} />}
      {adding && <AddDialog taken={children.map((c) => c.name.toLowerCase())} onClose={() => setAdding(false)}
        onAdded={(code) => { setAdding(false); setFilter(filters[0]); setShare(code) }} />}
    </div>
  )
}

export function Therapist() {
  const allowed = isSignedIn()
  useEffect(() => {
    document.title = 'Caseload | Trill'
    if (!allowed) location.replace('/app')
  }, [allowed])
  return allowed ? <Board /> : null
}
