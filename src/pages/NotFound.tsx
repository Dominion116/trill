import { BottomBar, LegalLinks } from '../components/legal'
import { Header, SplitCta } from '../components/ui'
import { mainNav } from '../content'

export function NotFound() {
  return (
    <div className="frame">
      <div className="sheet app-sheet">
        <Header {...mainNav} />
        <main className="wrap not-found">
          <img src="/art/bird.webp" alt="" width="256" height="256" />
          <p className="tag">Error 404</p>
          <h1 className="section-title">This page has flown away.</h1>
          <p className="lede">The address may have changed, or it may have been typed differently. If a therapist sent you a link, check that you copied all of it.</p>
          <div className="not-found__actions">
            <SplitCta href="/">Go to the home page</SplitCta>
          </div>
        </main>
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
