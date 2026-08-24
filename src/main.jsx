import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

const CareerStreetPrototype = lazy(() => import('./prototypes/CareerStreetPrototype.jsx'))
const showWorldPrototype = new URLSearchParams(window.location.search).get('world') === '1'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={null}>
      {showWorldPrototype ? <CareerStreetPrototype /> : <App />}
    </Suspense>
  </StrictMode>,
)
