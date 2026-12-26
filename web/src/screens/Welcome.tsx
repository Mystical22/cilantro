import { Pile } from '../Pile'
import { useEffect } from 'react'
import { Drawing } from '../pictures'
import { words } from '../words'

const pile = ['tomato', 'scallion', 'egg', 'avocado', 'soysauce', 'lemon', 'redonion', 'cilantro', 'noodles', 'chili', 'carrot', 'garlic', 'mushroom', 'butter', 'lime', 'cilantro']

/** What a new visitor sees before anything else, once. */
export function Welcome({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const leave = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    addEventListener('keydown', leave)
    return () => removeEventListener('keydown', leave)
  })
  return (
    <main className="welcome">
      <Pile names={matchMedia('(min-width: 800px)').matches ? pile : pile.slice(0, 10)} className="hero" />
      <header>
        <div className="welcome-title">
          <h1>{words.welcome}</h1>
          <button className="enter" title={words.enter} aria-label={words.enter} onClick={onClose}><svg viewBox="0 0 28 28" aria-hidden><path d="M4 14h20M16 6l8 8l-8 8" /></svg></button>
        </div>
        <p className="lead">{words.welcomeDetail}</p>
      </header>
      <ol className="tour">
        {words.tour.map(([drawing, title, detail]) => (
          <li key={title}>
            <Drawing name={drawing} />
            <div>
              <h2>{title}</h2>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  )
}
