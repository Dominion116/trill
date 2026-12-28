import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import './styles/practice.css'
import './styles/app.css'
import { Landing } from './pages/Landing'
import { Design } from './pages/Design'
import { Practice } from './pages/Practice'
import { Entry } from './pages/Entry'
import { Therapist } from './pages/Therapist'
import { Child } from './pages/Child'
import { Parent } from './pages/Parent'
import { Docs } from './pages/Docs'
import { Check } from './pages/Check'
import { Legal } from './pages/Legal'
import { NotFound } from './pages/NotFound'
import { privacy, terms } from './legal'
import { match, type Page } from './routes'

const { page, code, title, description } = match(location.pathname)
const views: Record<Page, () => ReactNode> = {
  landing: () => <Landing />, design: () => <Design />, docs: () => <Docs />, check: () => <Check />, entry: () => <Entry />,
  privacy: () => <Legal doc={privacy} />, terms: () => <Legal doc={terms} />,
  therapist: () => <Therapist />, child: () => <Child code={code} />, parent: () => <Parent code={code} />, practice: () => <Practice code={code} />,
  missing: () => <NotFound />,
}
// The server has already written these. This keeps them right on a host that serves one plain file.
document.title = title
document.querySelector('meta[name="description"]')?.setAttribute('content', description)

createRoot(document.getElementById('root')!).render(<StrictMode>{views[page]()}</StrictMode>)
