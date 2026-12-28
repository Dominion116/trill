import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { SplitCta, vars } from '../components/ui'
import { AppHeader, count, Dialog, HeardToast, heardMessage, lastPractised, plural, quiet, ShareDialog, Tries, type Heard } from '../components/caseload'
import { addChild, openDemo, reload, review, usePractice, type Child, type Flag } from '../practice/store'
import { positions, soundNames, type Position } from '../practice/words'
import { canSpeak } from '../sound'

const filters = [
  { id: 'all', label: 'Everyone', test: () => true, empty: '' },
  { id: 'review', label: 'Has tries to hear', test: (c: Child) => c.flags.length > 0, empty: 'You have heard every try. New ones will appear here after the next session.' },
  { id: 'quiet', label: 'Needs a reminder', test: quiet, empty: 'Everyone has practised in the last three days.' },
]

function Row({ child, onShare, onReview }: { child: Child; onShare: () => void; onReview: (f: Flag) => void }) {
  const [open, setOpen] = useState(false)
  const n = child.flags.length
  const shown = open && n > 0
  const id = `tries-${child.code}`
  return (
    <li className="row">
      <div className="row__main">
        <div className="row__who">
          <h3><a className="row__link" href={`/app/therapist/child/${child.code}`}>{child.name}</a></h3>
          <p>{child.guest ? 'This is you, when you try a session.' : `Practises ${child.focus}`}</p>
        </div>
        <div className="row__when">
          <span className={`badge ${quiet(child) ? 'badge--warning' : 'badge--success'}`}>{lastPractised(child)}</span>
          <p>{child.days ? `${count(child.days)} of the last seven days` : child.guest ? 'Try a session to begin.' : 'Send the link to begin.'}</p>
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

function AddDialog({ taken, onClose, onAdded }: { taken: string[]; onClose: () => void; onAdded: (code: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const name = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { ref.current?.showModal(); name.current?.focus() }, [])
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const value = String(data.get('name')).trim()
    const problem = !value ? 'Enter a first name or a nickname.'
      : taken.includes(value.toLowerCase()) ? `You already have a child called ${value}. Choose a different nickname.` : ''
    setError(problem)
    if (problem) return name.current!.focus()
    setBusy(true)
    try {
      const code = await addChild(value, String(data.get('sound')), data.get('position') as Position)
      ref.current?.close()
      onAdded(code)
    } catch {
      setBusy(false)
      setError('Trill could not add this child. Check your internet connection, then try again.')
    }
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
          {soundNames.map((s, i) => (
            <label key={s}><input type="radio" name="sound" value={s} defaultChecked={i === 0} /><span>{s}</span></label>
          ))}
        </fieldset>
        <fieldset className="choices">
          <legend>Where is the sound in the word?</legend>
          {positions.map((v, i) => (
            <label key={v}><input type="radio" name="position" value={v} defaultChecked={i === 0} /><span>{v.charAt(0).toUpperCase() + v.slice(1)}</span></label>
          ))}
        </fieldset>
        <div className="dialog__actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Adding this child' : 'Add this child'}</button>
          <button type="button" className="btn btn--secondary" onClick={() => ref.current?.close()}>Cancel</button>
        </div>
      </form>
    </Dialog>
  )
}

function Board() {
  const { status, children, practice } = usePractice()
  const [resetting, setResetting] = useState(false)
  const [filter, setFilter] = useState(filters[0])
  const [share, setShare] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [undo, setUndo] = useState<Heard>(null)
  const list = useRef<HTMLHeadingElement>(null)

  const waiting = children.filter((c) => c.flags.length)
  const visible = children.filter(filter.test)
  const shared = children.find((c) => c.code === share)
  const markHeard = (c: Child, f: Flag) => {
    void review(c.code, f.id)
    setUndo(heardMessage(c, f))
    list.current?.focus({ preventScroll: true })
  }

  const reset = async () => {
    setResetting(true)
    setUndo(null)
    try { await openDemo('fresh') } catch { /* The old copy is still there, and the page shows it again. */ }
    await reload()
    setResetting(false)
  }

  let body: ReactNode
  if (status === 'loading' || status === 'out') body = (
    <div role="status" className="skeletons"><p>Trill is waking up and opening your caseload.</p><span /><span /><span /></div>
  )
  else if (status === 'error') body = (
    <div className="blank" role="alert">
      <img src="/art/cloud.webp" alt="" width="256" height="256" />
      <h2>Trill could not open your caseload.</h2>
      <p>Check your internet connection, then try again. Nothing has been lost.</p>
      <button type="button" className="btn btn--primary" onClick={reload}>Try again</button>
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
        <AppHeader />
        <main id="main" tabIndex={-1} className="wrap caseload">
          <div className="caseload__head">
            <h1 className="section-title">
              {status !== 'ready' || !children.length ? 'This is your caseload.'
                : waiting.length ? `${count(waiting.length)} ${plural(waiting.length, 'child has', 'children have')} tries for you to hear.`
                : 'You have heard every try.'}
            </h1>
            {practice.demo && (
              <p className="caseload__note">
                This is your own copy of a sample practice. The children and scores are made up{canSpeak && ', and your browser reads the sample tries aloud'}.{' '}
                <button type="button" className="text-btn" onClick={reset} disabled={resetting}>{resetting ? 'Resetting the sample' : 'Reset the sample'}</button>
              </p>
            )}
          </div>
          <section aria-labelledby="list-title">
            <h2 id="list-title" className="sr-only" tabIndex={-1} ref={list}>Children</h2>
            {body}
          </section>
          {practice.demo && <section className="try-self" aria-labelledby="self-title">
            <img src="/art/mic.webp" alt="" width="256" height="256" />
            <div>
              <h2 id="self-title">You can try a session yourself.</h2>
              <p>Say ten words into your microphone and see what a child sees. The tries that go wrong will appear on this board for an hour.</p>
            </div>
            <SplitCta href="/app/practice/try">Try a session</SplitCta>
          </section>}
        </main>
      </div>
      <HeardToast heard={undo} onClose={() => setUndo(null)} />
      {shared && <ShareDialog child={shared} onClose={() => setShare(null)} />}
      {adding && <AddDialog taken={children.map((c) => c.name.toLowerCase())} onClose={() => setAdding(false)}
        onAdded={(code) => { setAdding(false); setFilter(filters[0]); setShare(code) }} />}
    </div>
  )
}

export function Therapist() {
  const { status } = usePractice()
  useEffect(() => { document.title = 'Caseload | Trill' }, [])
  useEffect(() => { if (status === 'out') location.replace('/app') }, [status])
  return <Board />
}
