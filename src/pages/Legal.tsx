import { Fragment, useEffect } from 'react'
import { BottomBar, LegalLinks } from '../components/legal'
import { Header } from '../components/ui'
import { updated, type Block, type LegalDoc } from '../legal'
import { Rows } from './Docs'

/** Turns [text](address) into a link. */
const withLinks = (text: string) => text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
  const [, label, href] = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? []
  return href ? <a key={i} href={href}>{label}</a> : <Fragment key={i}>{part}</Fragment>
})
const show = (b: Block, i: number) => typeof b === 'string' ? <p key={i}>{withLinks(b)}</p>
  : Array.isArray(b) ? <ul key={i} className="legal-list">{b.map((t) => <li key={t}>{t}</li>)}</ul>
  : <Rows key={i} head={b.head} rows={b.rows} />

export function Legal({ doc }: { doc: LegalDoc }) {
  // The page draws after the browser has looked for the part named in the address, so it is found again here.
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView() }, [])
  return (
    <div className="frame">
      <a className="skip-link" href="#main">Skip to the main content</a>
      <div className="sheet">
        <Header start={[{ href: '/#how', label: 'How it works' }, { href: '/docs', label: 'Guide' }]}
          end={[{ href: '/privacy', label: 'Privacy', current: location.pathname.startsWith('/privacy') }, { href: '/terms', label: 'Terms', current: location.pathname.startsWith('/terms') }]}
          cta={{ href: '/app', label: 'Open the demo' }} />
        <main id="main" tabIndex={-1} className="wrap docs">
          <h1 className="docs__title">{doc.title}</h1>
          <p className="lede">{doc.intro}</p>
          <p className="muted">These words were last changed on {updated}.</p>
          {doc.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`}><h2 id={`${s.id}-t`}>{s.title}</h2>{s.blocks.map(show)}</section>
          ))}
        </main>
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
