import '@fontsource-variable/newsreader'
import '@fontsource/courier-prime'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD) navigator.serviceWorker?.register('./sw.js').catch(() => {})
// Asks the browser not to clear recipes when it's low on space.
navigator.storage?.persist?.().catch(() => {})
