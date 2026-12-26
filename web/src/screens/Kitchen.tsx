import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { timesPlanned, type Book } from '../core/book'
import { addOwn, batchesListed, clearGroceries, ownItems, putBack, removeItem, restoreGroceries, servingsListed, setServings, toggleDish } from '../core/groceries'
import { missing, pantryNames } from '../core/pantry'
import { vibesIn, type Recipe } from '../core/recipe'
import { aisles, dishesWith, goesWell, type GroceryItem } from '../core/shopping'
import { drawingOf } from '../core/pictures'
import { DishPicture, Drawing, IngredientDrawing } from '../pictures'
import { Pile } from '../Pile'
import { sendText } from '../card'
import { change, useStore } from '../store'
import { AskServings, Eaters, Back, RecipeRow, useTask } from '../ui'
import { words } from '../words'

export function Kitchen() {
  return (
    <>
      <h1>{words.kitchen}</h1>
      <div className="rooms">
        {([
          ['groceries', words.shopTitle, ['scallion', 'milk', 'tomato']],
          ['plan', words.planTitle, ['d_salad', 'd_noodles', 'd_curry']],
          ['pantry', words.pantryTitle, ['spinach', 'egg', 'soysauce']],
        ] as const).map(([path, title, art]) => (
          <a key={path} className="room" href={`#/kitchen/${path}`}>
            <span className="trio">{art.map((name) => <Drawing key={name} name={name} />)}</span>
            <span className="row-title">{title}</span>
          </a>
        ))}
      </div>
    </>
  )
}

export function Pantry() {
  const { book } = useStore()
  const matches = book.recipes
    .filter((r) => r.ingredients.length)
    .map((recipe) => ({ recipe, need: missing(recipe, book.pantry) }))
    .sort((a, b) => a.need.length - b.need.length || b.recipe.cookedOn.length - a.recipe.cookedOn.length)
  const home = pantryNames(book.pantry).filter((x) => x.length > 2).map(drawingOf)
  const groups = [
    [words.ready, matches.filter((m) => m.need.length === 0)],
    [words.nearly, matches.filter((m) => m.need.length === 1 || m.need.length === 2)],
    [words.notToday, matches.filter((m) => m.need.length > 2)],
  ] as const
  return (
    <>
      <Back to="/kitchen">{words.kitchen}</Back>
      <h1>{words.pantryTitle}</h1>
      <Pile names={home} className="shelf" />
      <label>What's at home
        <textarea rows={4} value={book.pantry} placeholder={words.pantryExample}
          onChange={(e) => { const pantry = e.target.value; change((b) => ({ ...b, pantry })) }} />
      </label>
      <aside className="soon">
        <span className="trio">{['milk', 'lettuce', 'egg'].map((name) => <Drawing key={name} name={name} />)}</span>
        <div>
          <p className="stamp">{words.soon}</p>
          <h2>{words.fridgeTitle}</h2>
          <p className="small">{words.fridgeDetail}</p>
        </div>
      </aside>
      {!matches.length && <p className="empty">Add ingredients to your recipes first.</p>}
      {book.pantry.trim() && groups.map(([title, list]) => list.length > 0 && (
        <section key={title}>
          <h2>{title}</h2>
          <div className="rows">{list.map(({ recipe, need }) => (
            <RecipeRow key={recipe.id} recipe={recipe} note={need.length ? `Need ${need.join(', ')}` : undefined} />
          ))}</div>
        </section>
      ))}
    </>
  )
}

export function Groceries() {
  const { book } = useStore()
  const recipes = book.recipes.filter((r) => r.ingredients.length)
  const chosen = new Set(book.shopFor)
  const [note, setNote] = useState('')
  const task = useTask()
  const picked = recipes.filter((r) => chosen.has(r.id))
  /** Whether the list says which dishes everything is for. The button sits by the first aisle that has any. */
  const [isExplained, setIsExplained] = useState(false)
  const explainer = aisles.find((aisle) => book.groceries.some((g) => g.aisle === aisle && !g.isOwn))
  const tip = isExplained ? words.hideDishes : words.showDishes
  const inCart = book.groceries.filter((g) => g.isInCart).length
  const match = goesWell(picked, recipes, book.pantry)
  const toggle = (id: string) => { setNote(''); change((b) => toggleDish(b, id)) }
  const [isAdding, setIsAdding] = useState(false)
  const own = useRef<HTMLInputElement>(null), plus = useRef<HTMLButtonElement>(null)
  function toggleAdding() {
    setNote('')
    // Phones only bring up the keyboard if the box gets the focus within the tap itself.
    flushSync(() => setIsAdding(!isAdding))
    if (isAdding) plus.current?.focus()
    else own.current?.focus()
  }
  /** The list as it was before it was cleared, in case that was a slip. */
  const [cleared, setCleared] = useState<Book | null>(null)
  function clear() {
    setNote('')
    setCleared(book)
    setRemoved(null)
    change(clearGroceries)
  }
  const undoClear = () => { if (cleared) change((b) => restoreGroceries(b, cleared)); setCleared(null) }
  /** The last thing deleted, and where it was, in case that was a slip too. */
  const [removed, setRemoved] = useState<{ item: GroceryItem; index: number } | null>(null)
  function remove(item: GroceryItem, index: number) {
    setRemoved({ item, index })
    change((b) => removeItem(b, item))
  }
  const undoRemove = () => { if (removed) change((b) => putBack(b, removed.item, removed.index)); setRemoved(null) }
  const send = () => task.run(async () => {
    setNote('')
    const left = book.groceries.filter((g) => !g.isInCart).map((g) => `${g.name} ${g.amount}`.trim()).join('\n')
    if ((await sendText(left)) === 'copied') setNote('Copied, ready to paste.')
  })
  function tick(index: number) {
    setRemoved(null)
    change((b) => ({ ...b, groceries: b.groceries.map((g, i) => (i === index ? { ...g, isInCart: !g.isInCart } : g)) }))
  }

  return (
    <>
      <Back to="/kitchen">{words.kitchen}</Back>
      <h1>{words.shopTitle}</h1>
      {!recipes.length && <p className="empty">Add ingredients to your recipes first.</p>}
      {recipes.length > 0 && <Picker recipes={recipes} chosen={chosen} onRemove={toggle} />}
      {recipes.length > 0 && <Eaters recipes={picked} />}
      <AskServings recipes={picked} />
      {match && (
        <p>{match.recipe.title} {match.extra.length ? `only needs ${match.extra.join(' and ')} on top` : 'needs nothing extra'}. <button className="inline" onClick={() => toggle(match.recipe.id)}>Add it too</button></p>
      )}
      {picked.length > 0 && !book.groceries.some((g) => !g.isOwn) && !book.leftOut.length && <p>{words.haveAll}.</p>}
      <div className={`shop ${book.groceries.length ? '' : 'is-empty'}`}>
          <div className="basket">
            <div className="basket-top">
              {book.groceries.length > 0 && <>
                <button className="corner-button" data-tip={words.send} aria-label={words.send} onClick={send}><svg viewBox="0 0 28 28" aria-hidden><path d="M24.5 3.5L17.5 24.5L12.5 15.5L3.5 10.5Z" /><path d="M24.5 3.5L12.5 15.5" /></svg></button>
                <button className="corner-button" data-tip={words.clear} aria-label={words.clear} onClick={clear}><svg viewBox="0 0 28 28" aria-hidden><path d="M7 8.5L8.2 24H19.8L21 8.5" /><path d="M4.5 8.5H23.5M10.5 8.5V5H17.5V8.5M11.7 12.5L12.2 20M16.3 12.5L15.8 20" /></svg></button>
              </>}
              <button ref={plus} className={`corner-button plus ${isAdding ? 'open' : ''}`} data-tip={isAdding ? words.ownClose : words.ownOpen} aria-label={isAdding ? words.ownClose : words.ownOpen} aria-expanded={isAdding} onClick={toggleAdding}><svg viewBox="0 0 28 28" aria-hidden><path d="M14 5V23M5 14H23" /></svg></button>
            </div>
            {isAdding && <>
              <form className="own" onKeyDown={(e) => { if (e.key === 'Escape') toggleAdding() }} onSubmit={(e) => {
                e.preventDefault()
                const text = own.current!.value.trim()
                if (!text) return
                change((b) => addOwn(b, text))
                setNote(`Added ${ownItems(text).map((g) => g.name).join(', ')}.`)
                own.current!.value = ''
                own.current!.focus()
              }}>
                <label>{words.ownTitle}<input ref={own} name="own" autoComplete="off" enterKeyHint="done" placeholder={words.ownExample} /></label>
                <button className="cut">Add</button>
              </form>
              <p className="small own-hint">{words.ownHint}</p>
            </>}
            <p role="status" className="small">{note}{cleared && !book.groceries.length && <>{words.cleared} <button className="inline" onClick={undoClear}>Undo</button></>}</p>
            {task.problem && <p role="alert">{task.problem}</p>}
            <Pile basket names={book.groceries.filter((g) => g.isInCart).map((g) => drawingOf(g.name))} />
            {book.groceries.length > 0 && <p className="small">{inCart} of {book.groceries.length} in the basket</p>}
          </div>
          {(book.groceries.length > 0 || removed) && <section className="list">
            {aisles.filter((aisle) => book.groceries.some((g) => g.aisle === aisle)).map((aisle) => (
              <div key={aisle}>
                <div className="aisle">
                  <h2>{aisle}</h2>
                  {aisle === explainer && (
                    <button className={`corner-button ${isExplained ? 'on' : ''}`} data-tip={tip} aria-label={tip} aria-expanded={isExplained} onClick={() => setIsExplained(!isExplained)}>
                      <svg viewBox="0 0 28 28" aria-hidden><path d="M7 4h15v20H7z" /><path d="M4.5 8.5h5M4.5 14h5M4.5 19.5h5M13 9.5h5.5M13 14h5.5M13 18.5h3.5" /></svg>
                    </button>
                  )}
                </div>
                {book.groceries.map((g, i) => g.aisle === aisle && (
                  <Item key={`${g.name}|${g.amount}|${g.isOwn}`} name={g.name} onRemove={() => remove(g, i)}><label className="tick">
                    <input type="checkbox" checked={g.isInCart} onChange={() => tick(i)} />
                    <IngredientDrawing of={g.name} />
                    <span>{g.name}{isExplained && !g.isOwn && <> <small>{dishesWith(g.name, picked).join(', ')}</small></>}</span><span className="small">{g.amount}</span>
                  </label>
                  </Item>
                ))}
              </div>
            ))}
            {removed && <p role="status" className="removed">Deleted {removed.item.name}. <button className="inline" onClick={undoRemove}>Undo</button></p>}
          </section>}
      </div>
    </>
  )
}

/** One thing to buy. It can be swiped away to the left on a phone, and has a button everywhere else. */
function Item({ name, onRemove, children }: { name: string; onRemove: () => void; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number } | null>(null), by = useRef(0)
  function slide(x: number, isDragged = false) {
    by.current = x
    row.current!.classList.toggle('is-dragged', isDragged)
    row.current!.style.setProperty('--slide', `${x}px`)
  }
  function move(e: PointerEvent) {
    if (!from.current) return
    const x = e.clientX - from.current.x, y = e.clientY - from.current.y
    if (!by.current) {
      // Not clearly sideways yet. Up and down is for scrolling.
      if (x > -10 || Math.abs(x) < Math.abs(y) * 1.5) return
      row.current!.setPointerCapture(e.pointerId)
    }
    slide(Math.min(x, -1), true)
  }
  function end(isDone: boolean) {
    if (!from.current) return
    from.current = null
    if (!by.current) return
    const width = row.current!.offsetWidth
    if (!isDone || -by.current < Math.min(120, width * 0.35)) return slide(0)
    slide(-width)
    setTimeout(onRemove, 180)
  }
  return (
    <div ref={row} className="item"
      onPointerDown={(e) => { if (e.pointerType === 'touch' && e.isPrimary) { from.current = { x: e.clientX, y: e.clientY }; by.current = 0 } }}
      onPointerMove={move} onPointerUp={() => end(true)} onPointerCancel={() => end(false)}>
      {children}
      <button className="quiet delete" title="Delete" aria-label={`Delete ${name}`} onClick={onRemove}>×</button>
      <span className="behind" aria-hidden>Delete</span>
    </div>
  )
}

/** Recipes by meal type, with how many servings to shop for. One that suits two meals is under both. */
function Picker({ recipes, chosen, onRemove }: { recipes: Recipe[]; chosen: Set<string>; onRemove: (id: string) => void }) {
  const { book } = useStore()
  const [search, setSearch] = useState('')
  const wanted = search.trim().toLowerCase()
  const shown = recipes
    .filter((r) => !wanted || [r.title, ...r.ingredients].some((t) => t.toLowerCase().includes(wanted)))
    .sort((a, b) => a.title.localeCompare(b.title))
  const groups = [
    ...vibesIn(recipes).map((v) => [v, shown.filter((r) => r.vibes.includes(v))] as const),
    ['anytime', shown.filter((r) => !r.vibes.length)] as const,
  ].filter(([, list]) => list.length)
  // A long collection starts folded up. Searching opens what matches.
  const isLong = recipes.length > 10

  return (
    <fieldset className="picker">
      <legend>What are you cooking?</legend>
      <input type="search" aria-label="Search recipes" placeholder="Search names or ingredients" value={search} onChange={(e) => setSearch(e.target.value)} />
      {recipes.some((r) => chosen.has(r.id)) && (
        <div className="chips" role="group" aria-label="Chosen">
          {recipes.filter((r) => chosen.has(r.id)).map((r) => (
            <button key={r.id} type="button" className="chip" aria-label={`Remove ${r.title}`} onClick={() => onRemove(r.id)}>{r.title} <span aria-hidden>×</span></button>
          ))}
        </div>
      )}
      {groups.map(([type, list]) => {
        const count = list.filter((r) => chosen.has(r.id)).length
        return (
          <details key={`${type}${wanted && 'found'}`} open={!isLong || wanted !== ''}>
            <summary><h2>{type}</h2><span className="small">{count ? `${count} of ${list.length} chosen` : list.length}</span></summary>
            <div className="picks">
              {list.map((r) => {
                const times = timesPlanned(book, r.id), servings = servingsListed(book, r), batches = batchesListed(book, r)
                const about = [times > 0 && `planned ${times}x`, servings > 0 && r.makes && (batches === 1 ? 'one batch' : `${batches} batches`)].filter(Boolean).join(', ')
                const set = (n: number) => change((b) => setServings(b, r.id, n))
                return (
                  <div key={r.id} className="pick" role="group" aria-label={`Servings of ${r.title}`}>
                    <DishPicture title={r.title} recipeId={r.id} />
                    <span>{r.title}{about && <small>{about}</small>}</span>
                    <div className="count">
                      <button type="button" className="quiet" aria-label="One less" aria-disabled={!servings} onClick={() => servings && set(servings - 1)}>−</button>
                      <output>{servings}</output>
                      <button type="button" className="quiet" aria-label="One more" aria-disabled={servings >= 99} onClick={() => servings < 99 && set(servings + 1)}>+</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </details>
        )
      })}
      {!groups.length && <p>{words.noMatch}</p>}
    </fieldset>
  )
}
