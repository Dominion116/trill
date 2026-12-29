import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import encodeQR from 'qr'
import { dismissUnsaved, signOut, undoReview, usePractice, type Child, type Flag } from '../practice/store'
import { SaveDialog } from './account'

const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const count = (n: number) => words[n] ?? String(n)
export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export function lastPractised(c: Child) {
  if (c.lastDays === null) return 'Has not practised yet'
  if (c.lastDays === 0) return 'Practised today'
  if (c.lastDays === 1) return 'Practised yesterday'
  return `Last practised ${c.lastDays} days ago`
}
export const quiet = (c: Child) => c.lastDays === null || c.lastDays > 3

/** Plays what the child really said. */
function PlayButton({ flag, label }: { flag: Flag; label: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [failed, setFailed] = useState(false)
  const play = () => {
    const a = audio.current!
    a.currentTime = 0
    a.play().then(() => setFailed(false), () => setFailed(true))
  }
  return (
    <>
      <button type="button" className="round-btn round-btn--primary tries__play" onClick={play} aria-label={label}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.500 2.300v11.400c0 .6.700 1 1.200.6l8-5.700a.8.8 0 0 0 0-1.200l-8-5.700c-.5-.4-1.200 0-1.200.6Z" /></svg>
      </button>
      <audio ref={audio} src={`/api/tries/${flag.id}/clip`} preload="none" />
      {failed && <span className="sr-only" role="alert">This recording could not be played.</span>}
    </>
  )
}

export function Tries({ child, onReview }: { child: Child; onReview: (f: Flag) => void }) {
  return (
    <ul className="tries">
      {child.flags.map((f) => (
        <li key={f.id}>
          <PlayButton flag={f} label={`Play ${child.name}’s try at “${f.target}” from ${f.day}`} />
          <p>{child.name} tried “{f.target}”.<small>{f.day}</small></p>
          {f.heard ? <span className="badge badge--warning">Heard “{f.heard}”</span> : <span className="badge tries__unclear">Unclear</span>}
          <button type="button" className="btn btn--secondary btn--small" onClick={() => onReview(f)}
            aria-label={`Mark the try at “${f.target}” as heard and delete the recording`}>Mark as heard</button>
        </li>
      ))}
    </ul>
  )
}

export function Dialog({ ref, title, onClose, children }: { ref: Ref<HTMLDialogElement>; title: string; onClose?: () => void; children: ReactNode }) {
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="dialog__body"><h2>{title}</h2>{children}</div>
    </dialog>
  )
}

function QrCode({ text, label }: { text: string; label: string }) {
  const rows = encodeQR(text, 'raw', { border: 2 })
  const path = rows.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <svg className="qr" viewBox={`0 0 ${rows.length} ${rows.length}`} shapeRendering="crispEdges" role="img" aria-label={label}>
      <path d={path} fill="currentColor" />
    </svg>
  )
}

const shareKinds = [
  { id: 'practice', label: 'Child’s practice link', about: (n: string) => `This opens ${n}’s words. The child does not need an account or a nickname.`, open: 'Open the session' },
  { id: 'parent', label: 'Parent’s link', about: (n: string) => `This shows a parent how ${n}’s week went. It has no recordings and no notes.`, open: 'Open the summary' },
]

export function ShareDialog({ child, onClose }: { child: Child; onClose: () => void }) {
  const { practice } = usePractice()
  const ref = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState(shareKinds[0])
  const [note, setNote] = useState('')
  const link = `${location.origin}/app/${kind.id}/${child.code}`
  useEffect(() => { ref.current?.showModal() }, [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setNote('The link has been copied.') }
    catch { input.current?.select(); setNote('Your browser blocked copying. The link is selected, so you can copy it yourself.') }
  }
  return (
    <Dialog ref={ref} title={`Send a link for ${child.name}.`} onClose={onClose}>
      <fieldset className="choices">
        <legend>Who is the link for?</legend>
        {shareKinds.map((k) => (
          <label key={k.id}><input type="radio" name="kind" checked={k === kind} onChange={() => { setKind(k); setNote('') }} /><span>{k.label}</span></label>
        ))}
      </fieldset>
      <div className="share">
        <QrCode text={link} label={`QR code for ${child.name}’s ${kind.label.toLowerCase()}`} />
        <p>{kind.about(child.name)} Scan the code with a phone or tablet, or send the link.</p>
      </div>
      <div className="field dialog__field">
        <label htmlFor="share-link">Link</label>
        <input ref={input} id="share-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <small role="status">{note || (practice.temporary ? 'This practice is not saved, so the link stops working a day after you last use Trill.' : 'Anyone who has this link can open the page.')}</small>
      </div>
      <div className="dialog__actions">
        <button type="button" className="btn btn--primary" onClick={copy}>Copy the link</button>
        <a className="btn btn--secondary" href={link} target="_blank" rel="noreferrer">{kind.open}<span className="sr-only"> in a new tab</span></a>
      </div>
      <button type="button" className="dialog__close" onClick={() => ref.current?.close()}>Close</button>
    </Dialog>
  )
}

export function AppHeader() {
  const { practice, status, unsaved } = usePractice()
  const [saving, setSaving] = useState(false)
  return (
    <header className="site-header">
      <div className="site-header__bar">
        <a className="logo" href="/" aria-label="Trill home page">Trill</a>
        <p className="app-practice">{practice.name}</p>
        {practice.temporary ? <a className="btn btn--outline" href="/app/sign-in">Sign in</a>
          : <button type="button" className="btn btn--outline" onClick={() => signOut().finally(() => location.assign('/'))}>Sign out</button>}
      </div>
      {status === 'ready' && practice.temporary && (
        <div className="keep">
          <p>This practice is not saved. It will be deleted a day after you last use it.</p>
          <button type="button" className="btn btn--primary btn--small" onClick={() => setSaving(true)}>Save this practice</button>
        </div>
      )}
      {saving && <SaveDialog why="Give it a name and a passcode. The children and their recordings stay, and you can sign in from any device." onClose={() => setSaving(false)} />}
      {unsaved && (
        <p className="unsaved" role="alert">
          Trill could not save your last change. Check your internet connection, then make it again. <button type="button" className="text-btn" onClick={dismissUnsaved}>Close this message</button>
        </p>
      )}
    </header>
  )
}

export type Heard = { id: string; text: string } | null
export const heardMessage = (c: Child, f: Flag): Heard =>
  ({ id: f.id, text: `${c.name}’s try at “${f.target}” is marked as heard. Its recording will be deleted in one minute.` })

/** A little less than the minute for which the server can bring a try back. */
const UNDO_MS = 50_000

export function HeardToast({ heard, onClose }: { heard: Heard; onClose: () => void }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!heard) return
    const t = setTimeout(() => close.current(), UNDO_MS)
    return () => clearTimeout(t)
  }, [heard])
  return (
    <div className="toast-region" role="status">
      {heard && (
        <div className="toast">
          <p>{heard.text}</p>
          <button type="button" onClick={() => { void undoReview(heard.id); onClose() }}>Undo</button>
          <button type="button" onClick={onClose} aria-label="Close this message">
            <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" /></svg>
          </button>
        </div>
      )}
    </div>
  )
}
