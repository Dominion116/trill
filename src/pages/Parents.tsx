import { useEffect } from 'react'
import { BottomBar, LegalLinks } from '../components/legal'
import { Header, SplitCta } from '../components/ui'
import { mainNav } from '../content'
import { lastChild } from '../practice/device'

/** The parent's door. It opens the week of the child who last practised on this device, or asks for the parent's link. */
export function Parents() {
  const code = lastChild()
  useEffect(() => { if (code) location.replace(`/app/parent/${code}`) }, [code])
  return (
    <div className="frame">
      <div className="sheet app-sheet">
        <Header {...mainNav} />
        {code ? <main className="wrap caseload"><div role="status" className="skeletons"><p>Trill is opening your child’s week.</p><span /><span /></div></main> : (
          <main className="wrap not-found">
            <img src="/art/house.webp" alt="" width="256" height="256" />
            <p className="tag">I’m a parent</p>
            <h1 className="section-title">Open the parent link that your therapist sent you.</h1>
            <p className="lede">It shows your own child’s week, and you do not need an account. If you do not have a therapist, your child can practise on this device, and the week will then open here by itself.</p>
            <div className="not-found__actions"><SplitCta href="/app/start">Start practising with my child</SplitCta></div>
          </main>
        )}
        <footer className="wrap"><LegalLinks /></footer>
      </div>
      <BottomBar />
    </div>
  )
}
