import { useState } from 'react'
import { hasAccounts, useAccount } from '../account'
import { rankOf, recipesOn } from '../core/book'
import { bannerDrawings } from '../core/pictures'
import { facts, vibes, type Recipe, type Shelf, type Vibe } from '../core/recipe'
import { Pile } from '../Pile'
import { DishPicture } from '../pictures'
import { isSample, withoutSamples } from '../samples'
import { change, useStore } from '../store'
import { BasketButton, Confirm } from '../ui'
import { words } from '../words'
import { ScheduleButton } from './Schedule'

export function Garden({ shelf }: { shelf: Shelf }) {
  const { book } = useStore()
  const account = useAccount()
  const [vibe, setVibe] = useState<Vibe | ''>('')
  const [search, setSearch] = useState('')
  const [isClearing, setIsClearing] = useState(false)

  const all = recipesOn(book, shelf)
  const wanted = search.trim().toLowerCase()
  const shown = all.filter((r) =>
    (!vibe || r.vibes.includes(vibe)) &&
    (!wanted || [r.title, r.restaurant, ...r.ingredients].some((t) => t.toLowerCase().includes(wanted))))
  const groups = shelf === 'mine' ? [['', shown] as const] : [
    [words.fromInstagram, shown.filter((r) => r.source === 'instagram')] as const,
    [words.fromRestaurants, shown.filter((r) => r.source === 'restaurant')] as const,
    [words.fromElsewhere, shown.filter((r) => r.source === 'own' || r.source === 'link')] as const,
  ].filter(([, recipes]) => recipes.length)
  const heap = bannerDrawings(book, matchMedia('(min-width: 800px)').matches ? 26 : 13)

  return (
    <>
      <Pile names={heap.length > 3 ? heap : ['cilantro', 'tomato', 'egg', 'lemon', 'redonion']} className="hero" />
      <nav className="shelves" aria-label="Lists">
        <a href="#/" aria-current={shelf === 'mine' ? 'page' : undefined}>{words.mine}</a>
        <a href="#/seedlings" aria-current={shelf === 'wantToTry' ? 'page' : undefined}>{words.wantToTry}</a>
      </nav>
      {book.recipes.some(isSample) && (
        <p>{words.sample} <button className="inline" onClick={() => setIsClearing(true)}>{words.startFresh}</button></p>
      )}
      {all.length > 0 && (
        <div className="filters">
          <input type="search" aria-label="Search recipes" placeholder="Search names or ingredients" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="chips scroll" role="group" aria-label="Vibe">
            {vibes.map((v) => <button key={v} className="chip" aria-pressed={vibe === v} onClick={() => setVibe(vibe === v ? '' : v)}>{v}</button>)}
          </div>
        </div>
      )}
      {shown.length === 0 && (
        <p className="empty">{all.length ? words.noMatch : shelf === 'mine' ? words.mineEmpty : words.wantToTryEmpty}</p>
      )}
      {groups.map(([title, recipes]) => (
        <section key={title}>
          {title && <h2>{title}</h2>}
          <div className="poster">{recipes.map((r) => <Dish key={r.id} recipe={r} rank={rankOf(book, r.id)} />)}</div>
        </section>
      ))}
      <footer>
        <div className="actions">{hasAccounts && <a className="quiet" href="#/account">{account.status === 'out' ? 'Sign in' : 'Your account'}</a>}<a className="quiet" href="#/backup">Back up or restore</a></div>
        <p className="credit">{words.credit}</p>
      </footer>
      {isClearing && (
        <Confirm title={words.clearSamples} detail="The sample recipes go away. Anything you added stays." action="Remove"
          onClose={() => setIsClearing(false)} onYes={() => { change(withoutSamples); setIsClearing(false) }} />
      )}
    </>
  )
}

function Dish({ recipe, rank }: { recipe: Recipe; rank: number | null }) {
  const detail = [recipe.restaurant, facts(recipe)].filter(Boolean).join(', ')
  return (
    <div className="card">
      <a className="dish" href={`#/recipe/${recipe.id}`}>
        <span className="number">{rank && <><span className="sr">Ranked number </span>{rank}</>}</span>
        <DishPicture title={recipe.title} recipeId={recipe.id} />
        <span className="dish-title">{recipe.title}</span>
        {detail && <span className="small">{detail}</span>}
      </a>
      <div className="corner">
        <ScheduleButton recipe={recipe} />
        <BasketButton recipe={recipe} />
      </div>
    </div>
  )
}
