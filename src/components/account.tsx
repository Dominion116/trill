import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError } from '../practice/api'
import { createPractice, reload, signIn } from '../practice/store'
import { PASSCODE } from '../practice/words'
import { Dialog } from './caseload'

type Problem = { on: 'name' | 'passcode'; text: string } | null

/** Asks for a practice's name and passcode, to create a practice or to sign in to one. */
export function AccountForm({ mode, submit, busyLabel, onDone, children }: { mode: 'create' | 'sign-in'; submit: string; busyLabel: string; onDone: () => void; children?: ReactNode }) {
  const [problem, setProblem] = useState<Problem>(null)
  const [busy, setBusy] = useState(false)
  const name = useRef<HTMLInputElement>(null)
  const passcode = useRef<HTMLInputElement>(null)
  const id = useId()
  const creating = mode === 'create'

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const fail = (on: 'name' | 'passcode', text: string) => { setProblem({ on, text }); (on === 'name' ? name : passcode).current!.focus() }
    const n = name.current!.value.trim(), p = passcode.current!.value
    if (!n) return fail('name', creating ? 'Enter a name for your practice.' : 'Enter the name of your practice.')
    if (!p) return fail('passcode', creating ? 'Choose a passcode.' : 'Enter your passcode.')
    if (creating && p.length < PASSCODE) return fail('passcode', `Use at least ${PASSCODE} characters.`)
    setBusy(true)
    try {
      await (creating ? createPractice : signIn)(n, p)
      onDone()
    } catch (e) {
      setBusy(false)
      const status = e instanceof ApiError ? e.status : 0
      if (status === 409) return fail('name', 'Another practice already has this name. Please choose a different one.')
      fail('passcode', status === 401 ? 'The name and the passcode do not match. Check both, then try again.'
        : status === 429 ? (creating ? 'Trill is very busy. Please try again in an hour.' : 'There have been too many tries. Wait ten minutes, then try again.')
        : 'Trill could not be reached. Check your internet connection, then try again.')
    }
  }
  const field = (on: 'name' | 'passcode', help: string) => {
    const error = problem?.on === on ? problem.text : ''
    return {
      input: { id: `${id}-${on}`, 'aria-invalid': !!error, 'aria-describedby': `${id}-${on}-help`, onChange: () => problem && setProblem(null) },
      note: <small id={`${id}-${on}-help`} className={error ? 'field__error' : undefined} role={error ? 'alert' : undefined}>{error || help}</small>,
    }
  }
  const forName = field('name', creating ? 'This can be your own name or your clinic’s name.' : 'It is the name that you chose when you created it.')
  const forPasscode = field('passcode', creating ? `Use at least ${PASSCODE} characters, and write it down. We cannot find it for you later.` : 'Capital letters matter.')
  return (
    <form className="entry__form" onSubmit={send} noValidate>
      <div className="field">
        <label htmlFor={forName.input.id}>Practice name</label>
        <input ref={name} {...forName.input} maxLength={60} autoComplete="username" />
        {forName.note}
      </div>
      <div className="field">
        <label htmlFor={forPasscode.input.id}>Passcode</label>
        <input ref={passcode} {...forPasscode.input} type="password" maxLength={200} autoCapitalize="none" autoComplete={creating ? 'new-password' : 'current-password'} />
        {forPasscode.note}
      </div>
      <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? busyLabel : submit}</button>
      {children}
    </form>
  )
}

/** Gives a temporary practice a name and a passcode, so that it is kept. */
export function SaveDialog({ why, onClose, onSaved }: { why: string; onClose: () => void; onSaved?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <Dialog ref={ref} title="Save this practice." onClose={onClose}>
      <p>{why}</p>
      <AccountForm mode="create" submit="Save this practice" busyLabel="Saving this practice" onDone={() => { void reload().then(onSaved); ref.current?.close() }} />
      <button type="button" className="dialog__close" onClick={() => ref.current?.close()}>Close</button>
    </Dialog>
  )
}
