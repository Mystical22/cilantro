import { useState } from 'react'
import { addToPlan, timesPlanned, type Book } from '../core/book'
import { addDays, longDay, today } from '../core/days'
import { missing } from '../core/pantry'
import { planWeek } from '../core/plan'
import { needsRecipe, type Recipe } from '../core/recipe'
import { aisles, goesWell, sharedIn, shoppingList } from '../core/shopping'
import { drawingOf } from '../core/pictures'
import { Drawing, IngredientDrawing } from '../pictures'
import { Pile } from '../Pile'
import { sendText } from '../card'
import { change, useStore } from '../store'
import { Back, RecipeRow, useTask } from '../ui'
import { words } from '../words'

export function Kitchen() {
  return (
    <>
      <h1>{words.kitchen}</h1>
      <div className="rooms">
        {([
          ['pantry', words.pantryTitle, words.pantryDetail, ['spinach', 'egg', 'soysauce']],
          ['plan', words.planTitle, words.planDetail, ['d_salad', 'd_noodles', 'd_curry']],
          ['groceries', words.shopTitle, words.shopDetail, ['scallion', 'milk', 'tomato']],
        ] as const).map(([path, title, detail, art]) => (
          <a key={path} className="room" href={`#/kitchen/${path}`}>
            <span className="trio">{art.map((name) => <Drawing key={name} name={name} />)}</span>
            <span className="row-title">{title}</span>
            <span className="small">{detail}</span>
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
  const home = book.pantry.replaceAll(/ and /gi, ',').split(/[,;\n]/).filter((x) => x.trim().length > 2).map(drawingOf)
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

const listed = (uses: { name: string; recipes: string[] }[]) =>
  uses.map((u) => `${u.name} (${u.recipes.join(', ')})`).join('; ')

export function Plan() {
  const { book } = useStore()
  const [days, setDays] = useState(5)
  const [wishes, setWishes] = useState('')
  const [shuffle, setShuffle] = useState(0)
  const [plan, setPlan] = useState<{ day: string; recipe: Recipe }[]>([])
  const [isKept, setIsKept] = useState(false)
  const canPlan = book.recipes.some((r) => !needsRecipe(r) || r.link)

  function make() {
    const start = today()
    setPlan(planWeek(book, days, wishes, shuffle).map((recipe, i) => ({ day: addDays(start, i), recipe })))
    setShuffle(shuffle + 1)
    setIsKept(false)
  }
  const shared = sharedIn(plan.map((p) => p.recipe))
  return (
    <>
      <Back to="/kitchen">{words.kitchen}</Back>
      <h1>{words.planTitle}</h1>
      <div className="stepper">
        <button className="cut" aria-label="Fewer days" disabled={days <= 1} onClick={() => setDays(days - 1)}>−</button>
        <span aria-live="polite">{days} {days === 1 ? 'day' : 'days'}, starting today</span>
        <button className="cut" aria-label="More days" disabled={days >= 7} onClick={() => setDays(days + 1)}>+</button>
      </div>
      <label>Wishes
        <textarea rows={2} value={wishes} placeholder="Quick dinners, use up the spinach, no tofu..." onChange={(e) => setWishes(e.target.value)} />
      </label>
      {canPlan
        ? <button className="cut" onClick={make}>{plan.length ? words.replan : words.plan}</button>
        : <p className="empty">Write up a recipe or two first.</p>}
      {canPlan && shuffle > 0 && !plan.length && <p>Nothing fits those wishes. Try asking for less.</p>}
      {plan.length > 0 && (
        <section>
          <div className="menu">{plan.map(({ day, recipe }) => (
            <div key={day}><p className="small">{longDay(day)}</p><RecipeRow recipe={recipe} /></div>
          ))}</div>
          {shared.length > 0 && <p>Used more than once, so prep it together: {listed(shared)}.</p>}
          {isKept
            ? <p role="status">Added. <a className="inline" href="#/harvest">See it in your Harvest</a> or <a className="inline" href="#/kitchen/groceries">shop for it</a>.</p>
            : <button className="cut" onClick={() => {
                change((b) => addToPlan(b, plan.map((p) => ({ day: p.day, recipeId: p.recipe.id }))))
                setIsKept(true)
              }}>{words.keepPlan}</button>}
        </section>
      )}
    </>
  )
}

export function Groceries() {
  const { book } = useStore()
  const recipes = book.recipes.filter((r) => r.ingredients.length)
  const [chosen, setChosen] = useState(() => new Set(recipes.filter((r) => timesPlanned(book, r.id)).map((r) => r.id)))
  const [note, setNote] = useState('')
  const task = useTask()
  const picked = recipes.filter((r) => chosen.has(r.id))
  const shared = sharedIn(picked)
  const inCart = book.groceries.filter((g) => g.isInCart).length
  const match = goesWell(picked, recipes, book.pantry)

  const toggle = (id: string) => {
    const next = new Set(chosen)
    if (!next.delete(id)) next.add(id)
    setChosen(next)
  }
  /** A dish planned twice needs twice the shopping. */
  const bundle = (b: Book): Book => {
    const batches = picked.flatMap((r) => Array<Recipe>(Math.max(1, timesPlanned(b, r.id))).fill(r))
    return { ...b, groceries: shoppingList(batches, b.pantry) }
  }
  const tick = (index: number) => change((b) => ({
    ...b, groceries: b.groceries.map((g, i) => (i === index ? { ...g, isInCart: !g.isInCart } : g)),
  }))

  return (
    <>
      <Back to="/kitchen">{words.kitchen}</Back>
      <h1>{words.shopTitle}</h1>
      {!recipes.length && <p className="empty">Add ingredients to your recipes first.</p>}
      {recipes.length > 0 && (
        <fieldset className="picks">
          <legend>What are you cooking?</legend>
          {recipes.map((r) => {
            const times = timesPlanned(book, r.id)
            return (
              <label key={r.id} className="tick">
                <input type="checkbox" checked={chosen.has(r.id)} onChange={() => toggle(r.id)} />
                <span>{r.title}{times > 1 && `, ${times}x`}</span>
              </label>
            )
          })}
        </fieldset>
      )}
      {shared.length > 0 && <p>Buy once: {listed(shared)}.</p>}
      {match && (
        <p>{match.recipe.title} {match.extra.length ? `only needs ${match.extra.join(' and ')} on top` : 'needs nothing extra'}. <button className="inline" onClick={() => toggle(match.recipe.id)}>Add it too</button></p>
      )}
      {recipes.length > 0 && (
        <button className="cut" disabled={!picked.length} onClick={() => {
          change(bundle)
          setNote(shoppingList(picked, book.pantry).length ? '' : 'You already have everything.')
        }}>{words.shop}</button>
      )}
      <p role="status" className="small">{note}</p>

      {book.groceries.length > 0 && (
        <div className="shop">
          <div className="basket">
            <Pile basket names={book.groceries.filter((g) => g.isInCart).map((g) => drawingOf(g.name))} />
            <p className="small">{inCart} of {book.groceries.length} in the basket</p>
          </div>
          <section className="list">
            {aisles.filter((aisle) => book.groceries.some((g) => g.aisle === aisle)).map((aisle) => (
              <div key={aisle}>
                <h2>{aisle}</h2>
                {book.groceries.map((g, i) => g.aisle === aisle && (
                  <label key={i} className="tick">
                    <input type="checkbox" checked={g.isInCart} onChange={() => tick(i)} />
                    <IngredientDrawing of={g.name} />
                    <span>{g.name}</span><span className="small">{g.amount}</span>
                  </label>
                ))}
              </div>
            ))}
          </section>
        </div>
      )}
      {book.groceries.length > 0 && (
        <div className="actions">
          <button className="quiet" onClick={() => task.run(async () => {
            const left = book.groceries.filter((g) => !g.isInCart).map((g) => `${g.name} ${g.amount}`.trim()).join('\n')
            if ((await sendText(left)) === 'copied') setNote('Copied, ready to paste.')
          })}>Send the list</button>
          <button className="quiet" onClick={() => change((b) => ({ ...b, groceries: [] }))}>Clear the list</button>
        </div>
      )}
      {task.problem && <p role="alert">{task.problem}</p>}
    </>
  )
}
