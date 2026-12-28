import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { canSpeak, sayWord, trill } from '../sound'

export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties

export function Arrow({ dir = 'up-right', size = 20 }: { dir?: 'up-right' | 'left' | 'right'; size?: number }) {
  const angle = { 'up-right': -45, left: 180, right: 0 }[dir]
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" style={{ rotate: `${angle}deg` }} aria-hidden="true">
      <path d="M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5" />
    </svg>
  )
}

export function Sparkle({ size = 32, at }: { size?: number; at?: CSSProperties }) {
  return (
    <svg className={at ? 'sparkle sparkle--placed' : 'sparkle'} viewBox="0 0 40 40" fill="currentColor"
      style={{ ...vars({ '--size': `${size}px` }), ...at }} aria-hidden="true">
      <path d="M20 0c.9 13 5 18.600 20 20-15 1.400-19.100 7-20 20-.9-13-5-18.600-20-20 15-1.400 19.100-7 20-20Z" />
    </svg>
  )
}

export function SplitCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="split-cta" href={href}>
      <span className="split-cta__label">{children}</span>
      <span className="split-cta__arrow"><Arrow /></span>
    </a>
  )
}

/** Tracks the pointer over an element as --px and --py, from -1 to 1. */
function followPointer(el: HTMLElement, area: HTMLElement | Window = el) {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
  const move = (e: Event) => {
    const { clientX, clientY } = e as PointerEvent
    const r = area === window
      ? { left: 0, top: 0, width: innerWidth, height: innerHeight }
      : el.getBoundingClientRect()
    el.style.setProperty('--px', (((clientX - r.left) / r.width) * 2 - 1).toFixed(2))
    el.style.setProperty('--py', (((clientY - r.top) / r.height) * 2 - 1).toFixed(2))
  }
  const rest = () => { el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0') }
  area.addEventListener('pointermove', move, { passive: true })
  area.addEventListener('pointerleave', rest)
  return () => {
    area.removeEventListener('pointermove', move)
    area.removeEventListener('pointerleave', rest)
  }
}

/** One picture in a scene. x, y and w are percentages of the scene; depth is travel in pixels. */
export type Layer = { art: string; x: number; y: number; w: number; depth: number; tilt?: number }

export function Scene({ layers }: { layers: Layer[] }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => followPointer(ref.current!), [])
  return (
    <span className="scene" ref={ref} aria-hidden="true">
      {layers.map((l, i) => (
        <span key={l.art} className="scene__layer" style={vars({
          '--x': `${l.x}%`, '--y': `${l.y}%`, '--w': `${l.w}%`, '--depth': l.depth, '--tilt': `${l.tilt ?? 0}deg`, '--i': i,
        })}>
          <img src={`/art/${l.art}.webp`} alt="" width="256" height="256" />
        </span>
      ))}
    </span>
  )
}

/** Returns a class that replays a one-shot animation each time `play` is called. */
export function useOneShot(name: string, ms: number) {
  const [on, setOn] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const play = () => {
    clearTimeout(timer.current)
    setOn(false)
    requestAnimationFrame(() => {
      setOn(true)
      timer.current = window.setTimeout(() => setOn(false), ms)
    })
  }
  return [on ? name : '', play] as const
}

export type Sound = { id: string; sound: string; word: string; fill: string; layers: Layer[] }

export function SoundTile({ item }: { item: Sound }) {
  const [bouncing, bounce] = useOneShot('is-bouncing', 800)
  return (
    <button type="button" className={`tile ${bouncing}`} onClick={() => { bounce(); sayWord(item.word) }}
      aria-label={canSpeak ? `Hear the word “${item.word}”, which practises the ${item.sound} sound` : `${item.sound} as in ${item.word}`}>
      <span className="tile__face" style={vars({ '--fill': item.fill })}><Scene layers={item.layers} /></span>
      <span className="tile__label">{item.sound}, as in “{item.word}”</span>
    </button>
  )
}

export function StepCard({ title, text, href, linkLabel, fill, layers, solid = false }: {
  title: string; text: string; href: string; linkLabel: string; fill: string; layers: Layer[]; solid?: boolean
}) {
  return (
    <article className={solid ? 'step-card step-card--solid' : 'step-card'}>
      <div className="step-card__head">
        <h3>{title}</h3>
        <a className={`round-btn ${solid ? 'round-btn--orange' : 'round-btn--primary'}`} href={href} aria-label={linkLabel}
          style={solid ? { color: 'var(--color-ink)' } : undefined}>
          <Arrow />
        </a>
      </div>
      <p className="step-card__text">{text}</p>
      <div className="step-card__media" style={vars({ '--fill': fill })}><Scene layers={layers} /></div>
    </article>
  )
}

export function Bird() {
  const ref = useRef<HTMLSpanElement>(null)
  const [singing, sing] = useOneShot('is-singing', 1400)
  useEffect(() => followPointer(ref.current!, window), [])
  return (
    <span className={`bird ${singing}`} ref={ref}>
      <button type="button" className="bird__pill" aria-label="Hear the bird trill" onClick={() => { sing(); trill() }}>
        <img className="bird__img" src="/art/bird.webp" alt="" width="256" height="256" />
      </button>
      {singing && [-0.9, 0.1, 0.95].map((dx, i) => (
        <img key={dx} className="bird__note" src="/art/note.webp" alt="" width="256" height="256"
          style={vars({ '--i': i, '--dx': `${dx}em`, '--r': `${dx * 18}deg` })} />
      ))}
    </span>
  )
}

export type NavItem = { href: string; label: string; current?: boolean }

export function Header({ start, end, cta }: { start: NavItem[]; end: NavItem[]; cta: NavItem }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus() }
    }
    const onOutside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
    }
  }, [open])

  const link = (n: NavItem) => (
    <a key={n.href} className="nav-link" href={n.href} aria-current={n.current ? 'page' : undefined}>{n.label}</a>
  )
  return (
    <header className="site-header" ref={ref}>
      <nav className="site-header__bar" aria-label="Main">
        <div className="site-header__links">{start.map(link)}</div>
        <a className="logo" href="/" aria-label="Trill home page">Trill</a>
        <div className="site-header__links site-header__links--end">
          {end.map(link)}
          <a className="btn btn--outline" href={cta.href}>{cta.label} <Arrow size={14} /></a>
        </div>
        <button ref={button} type="button" className="menu-button" aria-expanded={open} aria-controls={menuId}
          aria-label={open ? 'Close the menu' : 'Open the menu'} onClick={() => setOpen(!open)}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 7h14" /><path d="M3 13h14" />
          </svg>
        </button>
        {open && (
          <ul className="menu" id={menuId} onClick={() => setOpen(false)}>
            {[...start, ...end].map((n) => (
              <li key={n.href}><a href={n.href} aria-current={n.current ? 'page' : undefined}>{n.label}</a></li>
            ))}
            <li><a className="menu__cta" href={cta.href}>{cta.label} <Arrow /></a></li>
          </ul>
        )}
      </nav>
    </header>
  )
}
