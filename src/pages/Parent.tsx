import { useEffect } from 'react'
import { count } from '../components/caseload'
import { LegalLinks } from '../components/legal'
import { Sparkle, SplitCta, vars } from '../components/ui'
import { api, zone } from '../practice/api'
import { forgetChild, lastChild } from '../practice/device'
import { complete, useLoaded } from '../practice/store'
import { tips, type ChildRecord } from '../practice/words'

export function Parent({ code }: { code: string }) {
  const [loaded, again] = useLoaded(() => api<{ temporary: boolean; child: ChildRecord }>(`/parent/${code}?zone=${encodeURIComponent(zone)}`))
  const child = typeof loaded === 'object' ? complete(loaded.child) : undefined
  const temporary = typeof loaded === 'object' && loaded.temporary
  // The child who last practised here may have been deleted since, so the parent starts again at their own page.
  const gone = loaded === 'missing' && lastChild() === code
  useEffect(() => { if (gone) { forgetChild(); location.replace('/app/parent') } }, [gone])
  const name = child?.name
  useEffect(() => { document.title = name ? `${name}’s week | Trill` : 'Weekly summary | Trill' }, [name])
  const best = child?.week.reduce((a, b) => (b.said && b.clear / b.said > (a.said && a.clear / a.said) ? b : a))
  return (
    <div className="frame">
      <div className="sheet app-sheet">
        <header className="site-header"><div className="site-header__bar">
          <a className="logo" href="/" aria-label="Trill home page">Trill</a>
          {child && <a className="btn btn--outline" href={`/app/practice/${code}`}>Start practising</a>}
        </div></header>
        {loaded === 'loading' || gone ? (
          <main className="wrap caseload"><div role="status" className="skeletons"><p>Trill is opening this summary.</p><span /><span /></div></main>
        ) : loaded === 'error' ? (
          <main className="wrap blank app-missing" role="alert">
            <img src="/art/cloud.webp" alt="" width="256" height="256" />
            <h1 className="section-title">Trill could not open this summary.</h1>
            <p className="lede">Check your internet connection, then try again.</p>
            <button type="button" className="btn btn--primary" onClick={again}>Try again</button>
          </main>
        ) : !child ? (
          <main className="wrap blank app-missing">
            <img src="/art/key.webp" alt="" width="256" height="256" />
            <h1 className="section-title">This summary link does not work.</h1>
            <p className="lede">Check that the whole link was copied, or ask your therapist to send a new one.</p>
            <SplitCta href="/">Go to the home page</SplitCta>
          </main>
        ) : !child.said ? (
          <main className="wrap blank app-missing">
            <img src="/art/bird.webp" alt="" width="256" height="256" />
            <h1 className="section-title">{child.name} has not practised yet.</h1>
            <p className="lede">The first session takes a few minutes. Find a quiet place, and stay close by to help with the microphone.</p>
            <SplitCta href={`/app/practice/${code}`}>Start the first session</SplitCta>
          </main>
        ) : (
          <main className="wrap parent">
            <section className="parent__hero">
              <Sparkle size={40} at={{ insetInlineEnd: '6%', insetBlockStart: '10%' }} />
              <h1 className="section-title">{child.name} practised on {count(child.days).toLowerCase()} {child.days === 1 ? 'day' : 'days'} this week.</h1>
              <p className="lede">{child.name} said {child.said} words, and {child.clear} of them were clear.
                {child.days > 1 && best && ` The best day was ${best.day}, with ${best.clear} clear ${best.clear === 1 ? 'word' : 'words'} out of ${best.said}.`}</p>
              <ul className="parent__days">
                {child.week.map((d) => (
                  <li key={d.day} className={d.said ? 'is-done' : ''}>
                    <span className="parent__face">{d.said > 0 && <img src="/art/star.webp" alt="" width="256" height="256" />}</span>
                    <span aria-hidden="true">{d.day.slice(0, 3)}</span>
                    <span className="sr-only">{d.day}: {d.said ? 'practised' : 'no practice'}</span>
                  </li>
                ))}
              </ul>
              <p className="muted">A star means that {child.name} practised that day.</p>
            </section>
            <div className="parent__cards">
              <section className="parent__card" style={vars({ '--fill': 'var(--color-orange)' })}>
                <img src="/art/mouth.webp" alt="" width="256" height="256" />
                <h2>{tips[child.sound] ? `This week’s sound is ${child.sound}.` : 'This week has a mix of sounds.'}</h2>
                <p>{tips[child.sound]
                  ? `${child.name} is practising it ${child.position} of words. The tip to remember is this: ${tips[child.sound].charAt(0).toLowerCase()}${tips[child.sound].slice(1)}`
                  : 'Trill gives a tip for each sound when a word goes wrong.'}</p>
              </section>
              <section className="parent__card" style={vars({ '--fill': 'var(--color-sky)' })}>
                <img src="/art/house.webp" alt="" width="256" height="256" />
                <h2>You can help in small ways.</h2>
                <p>Choose the same quiet time each day and praise the effort. If a word goes wrong, say it clearly yourself and move on.</p>
              </section>
              <section className="parent__card" style={vars({ '--fill': 'var(--color-pink)' })}>
                <img src="/art/headphone.webp" alt="" width="256" height="256" />
                <h2>The therapist hears the hard words.</h2>
                <p>{temporary
                  ? 'Only tries that went wrong are kept. Everything here is deleted a day after you last use Trill, unless a therapist saves the practice.'
                  : 'Only tries that went wrong are kept for the therapist. They are deleted once heard, or after 30 days.'}</p>
              </section>
            </div>
            <section className="again">
              <img src="/art/mic.webp" alt="" width="256" height="256" />
              <div>
                <h2>{child.lastDays === 0 ? `${child.name} has already practised today.` : `${child.name} has not practised today.`}</h2>
                <p>{child.lastDays === 0 ? 'You are welcome to do another session.' : 'A session has up to ten words and takes a few minutes.'}</p>
              </div>
              <SplitCta href={`/app/practice/${code}`}>Start practising</SplitCta>
            </section>
          </main>
        )}
        <footer className="wrap"><LegalLinks /></footer>
      </div>
    </div>
  )
}
