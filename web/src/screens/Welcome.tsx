import { Pile } from '../Pile'
import { useEffect, useState } from 'react'
import { hasAccounts, prepare, useAccount } from '../account'
import { Drawing } from '../pictures'
import { words } from '../words'
import { SignIn } from './SignIn'

const pile = ['tomato', 'scallion', 'egg', 'avocado', 'soysauce', 'lemon', 'redonion', 'cilantro', 'noodles', 'chili', 'carrot', 'garlic', 'mushroom', 'butter', 'lime', 'cilantro']

/** What a new visitor sees before anything else, once. Then they make a profile or explore first, unless they only came back for a look. */
export function Welcome({ isNew, onClose }: { isNew: boolean; onClose: () => void }) {
  const { status } = useAccount()
  const [isJoining, setIsJoining] = useState(false)
  // Ready before the button is there, so the browser lets Google's window open.
  useEffect(() => { if (isNew && hasAccounts) prepare().catch(() => {}) }, [isNew])
  useEffect(() => { if (isJoining && status === 'in') onClose() })
  const next = () => { if (!isNew || !hasAccounts || status === 'in') return onClose(); setIsJoining(true); scrollTo(0, 0) }
  useEffect(() => {
    const leave = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    addEventListener('keydown', leave)
    return () => removeEventListener('keydown', leave)
  })
  if (isJoining) return (
    <main className="welcome">
      <Pile names={pile.slice(0, 10)} className="hero" />
      <h1>{words.joinTitle}</h1>
      <div className="start">
        <section>
          <Drawing name="portrait" />
          <div><h2>{words.profileTitle}</h2><p>{words.profileDetail}</p></div>
          <SignIn action="Continue with Google" />
        </section>
        <section>
          <Drawing name="d_noodles" />
          <div><h2>{words.exploreTitle}</h2><p>{words.exploreDetail}</p></div>
          <div className="choices"><button className="cut light" onClick={onClose}>Look around</button></div>
        </section>
      </div>
      <p className="small">{words.photosStay} <a href="#/privacy" onClick={onClose}>What Cilantro keeps</a></p>
    </main>
  )
  return (
    <main className="welcome">
      <Pile names={matchMedia('(min-width: 800px)').matches ? pile : pile.slice(0, 10)} className="hero" />
      <header>
        <h1><button className="enter" title={words.enter} onClick={next}>{words.welcome} <svg viewBox="0 0 28 28" aria-hidden><path d="M4 14h20M16 6l8 8l-8 8" /></svg></button></h1>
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
      {/* New people get this link on the next page, with the account. */}
      {!isNew && <p className="small"><a href="#/privacy">What Cilantro keeps</a></p>}
    </main>
  )
}
