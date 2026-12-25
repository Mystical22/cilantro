import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/newsreader/opsz.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { drawings } from './pictures'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD) {
  navigator.serviceWorker?.register('./sw.js').catch(() => {})
  // Fetches every drawing once things are quiet, so they're there without signal too.
  navigator.serviceWorker?.ready.then(() => setTimeout(() => Object.values(drawings).forEach((url) => fetch(url).catch(() => {})), 4000))
}
// Asks the browser not to clear recipes when it's low on space.
navigator.storage?.persist?.().catch(() => {})
