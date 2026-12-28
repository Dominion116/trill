import { StrictMode } from 'react'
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
import { NotFound } from './pages/NotFound'

const path = location.pathname.replace(/\/+$/, '') || '/'
const [, practice] = path.match(/^\/app\/practice\/([\w-]+)$/) ?? []
const [, parent] = path.match(/^\/app\/parent\/([\w-]+)$/) ?? []
const [, child] = path.match(/^\/app\/therapist\/child\/([\w-]+)$/) ?? []
const page = path === '/' ? <Landing />
  : path === '/design' ? <Design />
  : path === '/app' ? <Entry />
  : path === '/app/therapist' ? <Therapist />
  : path === '/docs' ? <Docs />
  : path === '/check' ? <Check />
  : child ? <Child code={child} />
  : parent ? <Parent code={parent} />
  : practice ? <Practice code={practice} />
  : <NotFound />

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
