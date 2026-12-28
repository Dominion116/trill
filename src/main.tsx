import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import { Landing } from './pages/Landing'
import { Design } from './pages/Design'
import { NotFound } from './pages/NotFound'

const path = location.pathname.replace(/\/+$/, '') || '/'
const page = path === '/' ? <Landing /> : path === '/design' ? <Design /> : <NotFound />

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
