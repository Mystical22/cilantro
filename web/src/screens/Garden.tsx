import { useState } from 'react'
import { recipesOn } from '../core/book'
import { vibes, type Shelf, type Vibe } from '../core/recipe'
import { isSample, withoutSamples } from '../samples'
import { change, useStore } from '../store'
import { Confirm, RecipeRows } from '../ui'
import { words } from '../words'
import { AddRecipe } from './Forms'

export function Garden({ shelf }: { shelf: Shelf }) {
  const { book } = useStore()
  const [vibe, setVibe] = useState<Vibe | ''>('')
  const [search, setSearch] = useState('')
  const [isAdding, setIsAdding] = useState(false)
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

  return (
    <>
      <header className="page-top">
        <h1>Cilantro</h1>
        <button className="cut" onClick={() => setIsAdding(true)}>{words.add}</button>
      </header>
      {book.recipes.some(isSample) && (
        <p className="sample">{words.sample} <button className="inline" onClick={() => setIsClearing(true)}>{words.startFresh}</button></p>
      )}
      <nav className="switch" aria-label="Lists">
        <a href="#/" aria-current={shelf === 'mine' ? 'page' : undefined}>{words.mine}</a>
        <a href="#/seedlings" aria-current={shelf === 'wantToTry' ? 'page' : undefined}>{words.wantToTry}</a>
      </nav>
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
          <RecipeRows recipes={recipes} />
        </section>
      ))}
      <footer><a className="quiet" href="#/backup">Back up or restore</a></footer>
      {isClearing && (
        <Confirm title={words.clearSamples} detail="The sample recipes go away. Anything you added stays." action="Remove"
          onClose={() => setIsClearing(false)} onYes={() => { change(withoutSamples); setIsClearing(false) }} />
      )}
      {isAdding && <AddRecipe onClose={() => setIsAdding(false)} />}
    </>
  )
}
