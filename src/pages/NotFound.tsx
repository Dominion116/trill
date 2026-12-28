import { useEffect } from 'react'
import { SplitCta } from '../components/ui'

export function NotFound() {
  useEffect(() => { document.title = 'Page not found | Trill' }, [])
  return (
    <div className="frame">
      <main className="sheet not-found wrap">
        <h1 className="section-title">We could not find that page.</h1>
        <p className="lede">The address may have changed, or it may have been typed differently.</p>
        <SplitCta href="/">Go to the home page</SplitCta>
      </main>
    </div>
  )
}
