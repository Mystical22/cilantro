import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/newsreader/opsz.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { drawings } from './pictures'
import './style.css'

/** Opens once the sprig has grown and the letters are ready, so the food starts falling when it can be seen. */
async function open() {
  const opening = document.getElementById('opening')
  const grown = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, 1150 - performance.now())
  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
  await Promise.all([pause(grown), Promise.race([document.fonts.ready, pause(3000)])])
  createRoot(document.getElementById('root')!).render(<App />)
  opening?.classList.add('done')
  setTimeout(() => opening?.remove(), 400)
}
open()

if (import.meta.env.PROD) {
  navigator.serviceWorker?.register('./sw.js').catch(() => {})
  // Fetches every drawing once things are quiet, so they're there without signal too.
  navigator.serviceWorker?.ready.then(() => setTimeout(() => Object.values(drawings).forEach((url) => fetch(url).catch(() => {})), 4000))
}
// Asks the browser not to clear recipes when it's low on space.
navigator.storage?.persist?.().catch(() => {})
