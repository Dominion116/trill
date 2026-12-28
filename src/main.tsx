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
import { NotFound } from './pages/NotFound'

const path = location.pathname.replace(/\/+$/, '') || '/'
const practice = path.match(/^\/app\/practice\/([\w-]+)$/)
const page = path === '/' ? <Landing />
  : path === '/design' ? <Design />
  : path === '/app' ? <Entry />
  : path === '/app/therapist' ? <Therapist />
  : practice ? <Practice code={practice[1]} />
  : <NotFound />

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
