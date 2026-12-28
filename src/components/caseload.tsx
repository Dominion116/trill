import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import encodeQR from 'qr'
import { dismissUnsaved, signOut, undoReview, usePractice, type Child, type Flag } from '../practice/store'
import { canSpeak, sayWord } from '../sound'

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

/** Plays a real recording, or reads a sample try aloud when there is no recording. */
function PlayButton({ flag, label }: { flag: Flag; label: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [failed, setFailed] = useState(false)
  if (!flag.clip && !canSpeak) return null
  const play = () => {
    if (!flag.clip) return sayWord(flag.heard ?? flag.target)
    const a = audio.current!
    a.currentTime = 0
    a.play().then(() => setFailed(false), () => setFailed(true))
  }
  return (
    <>
      <button type="button" className="round-btn round-btn--primary board__play" onClick={play} aria-label={label}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.500 2.300v11.400c0 .6.700 1 1.200.6l8-5.700a.8.8 0 0 0 0-1.200l-8-5.700c-.5-.4-1.200 0-1.200.6Z" /></svg>
      </button>
      {flag.clip && <audio ref={audio} src={`/api/tries/${flag.id}/clip`} preload="none" />}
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
          {f.heard ? <span className="badge badge--warning">Heard “{f.heard}”</span> : <span className="badge board__unclear">Unclear</span>}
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
  { id: 'practice', label: 'Practice session', about: (n: string) => `This opens ${n}’s words. The child can use it without an account.`, open: 'Open the session' },
  { id: 'parent', label: 'Parent’s summary', about: (n: string) => `This shows a parent how ${n}’s week went. It has no recordings.`, open: 'Open the summary' },
]

export function ShareDialog({ child, onClose }: { child: Child; onClose: () => void }) {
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
    <Dialog ref={ref} title={`Share a link for ${child.name}.`} onClose={onClose}>
      <fieldset className="choices">
        <legend>What would you like to share?</legend>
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
        <small role="status">{note || 'Anyone who has this link can open the page.'}</small>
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
  const { practice, unsaved } = usePractice()
  return (
    <header className="site-header">
      <div className="site-header__bar">
        <a className="logo" href="/" aria-label="Trill home page">Trill</a>
        <p className="app-practice">{practice.name}</p>
        <button type="button" className="btn btn--outline" onClick={() => signOut().finally(() => location.assign('/app'))}>Sign out</button>
      </div>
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
  ({ id: f.id, text: `${c.name}’s try at “${f.target}” is marked as heard. ${f.clip ? 'Its recording will be deleted in one minute.' : ''}`.trim() })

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
