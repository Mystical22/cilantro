import { Pile } from '../Pile'
import { Drawing } from '../pictures'
import { words } from '../words'

const pile = ['tomato', 'scallion', 'egg', 'avocado', 'soysauce', 'lemon', 'redonion', 'cilantro', 'noodles', 'chili', 'carrot', 'garlic', 'mushroom', 'butter', 'lime', 'cilantro']

/** What a new visitor sees before anything else, once. */
export function Welcome({ onStart, onAdd }: { onStart: () => void; onAdd: () => void }) {
  return (
    <main className="welcome">
      <Pile names={matchMedia('(min-width: 800px)').matches ? pile : pile.slice(0, 10)} className="hero" />
      <header>
        <h1>{words.welcome}</h1>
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
      <div className="start">
        <button className="cut" onClick={onStart}>{words.start}</button>
        <button className="quiet" onClick={onAdd}>{words.startAdding}</button>
      </div>
      <p className="small">{words.privacy}</p>
    </main>
  )
}
