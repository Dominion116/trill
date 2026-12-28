import { useEffect, useRef, useState } from 'react'
import { Arrow } from './ui'

/** The links that belong at the foot of every public page. */
export function LegalLinks() {
  return (
    <nav className="legal-links" aria-label="Policies">
      <a href="/docs">Read the guide</a><a href="/privacy">Privacy policy</a><a href="/terms">Terms and conditions</a>
    </nav>
  )
}

const SEEN = 'trill-cookie-notice'
const seen = () => { try { return localStorage.getItem(SEEN) === 'yes' } catch { return false } }

/**
 * The bar at the bottom of public pages. It holds the cookie notice first, and then on phones a button that stays in reach.
 * The button hides while an element marked `data-cta` shows the same action.
 */
export function BottomBar({ cta }: { cta?: { href: string; label: string } }) {
  const [notice, setNotice] = useState(() => !seen())
  const [away, setAway] = useState(false)
  const visible = useRef(new Set<Element>())
  useEffect(() => {
    if (!cta) return
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) visible.current[e.isIntersecting ? 'add' : 'delete'](e.target)
      setAway(visible.current.size === 0)
    })
    document.querySelectorAll('[data-cta]').forEach((el) => watch.observe(el))
    return () => watch.disconnect()
  }, [cta])
  const close = () => {
    try { localStorage.setItem(SEEN, 'yes') } catch { /* The notice will show again next time. */ }
    setNotice(false)
  }
  if (notice) return (
    <section className="cookie-notice" aria-label="Cookie notice">
      <p>Trill uses one cookie, which keeps you signed in or keeps your demo open. We do not use cookies for advertising or tracking. <a href="/privacy#cookies">Read more about cookies</a></p>
      <button type="button" className="btn btn--primary btn--small" onClick={close}>I understand</button>
    </section>
  )
  return cta ? (
    <div className={`sticky-cta ${away ? 'is-shown' : ''}`} inert={!away}>
      <a className="btn btn--primary" href={cta.href}>{cta.label} <Arrow size={14} /></a>
    </div>
  ) : null
}
