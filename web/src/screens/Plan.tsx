import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { addToPlan, findRecipe, movePlanned, planFor, removeFromPlan, slots, type PlannedMeal, type Slot } from '../core/book'
import { addDays, dateOf, longDay, today } from '../core/days'
import { clearGroceries, listPlanned, notListed } from '../core/groceries'
import { vibes, vibesIn, type Vibe } from '../core/recipe'
import { fillWeek } from '../core/plan'
import type { Recipe } from '../core/recipe'
import { useDrag } from '../drag'
import { hasLearned, learn } from '../learned'
import { DishPicture } from '../pictures'
import { change, useStore } from '../store'
import { AskServings, Back, Confirm, Eaters } from '../ui'
import { words } from '../words'

/** A recipe picked from the row, or a meal that's already on the plan. */
interface Picked { recipeId: string; planId?: string }

export function Plan() {
  const { book } = useStore()
  const [start, setStart] = useState(today)
  const [search, setSearch] = useState('')
  const [choice, setOnly] = useState<Vibe | ''>('')
  const [isFiltering, setIsFiltering] = useState(false)
  const filter = useRef<HTMLButtonElement>(null)
  const [isSearching, setIsSearching] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const glass = useRef<HTMLButtonElement>(null)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [spot, setSpot] = useState<{ day: string; slot: Slot } | null>(null)
  const [wishes, setWishes] = useState('')
  const [fills, setFills] = useState<Slot[]>(['dinner'])
  const [shuffle, setShuffle] = useState(() => Math.floor(Math.random() * 13))
  const [filled, setFilled] = useState<string[]>([])
  const [note, setNote] = useState('')
  /** Where a dish landed, only for screen readers. Everyone else can see it. */
  const [landed, setLanded] = useState('')
  const [knowsHow, setKnowsHow] = useState(() => book.plan.length > 0 || hasLearned('cilantro-planned'))
  /** The meal that was just taken off, in case it slipped. */
  const [removed, setRemoved] = useState<PlannedMeal | null>(null)

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const week = book.plan.filter((p) => days.includes(p.day))
  const toList = notListed(book, week), ahead = week.filter((p) => p.day >= today()), isAnyListed = ahead.some((p) => p.isListed)
  const title = (id: string) => findRecipe(book, id)?.title ?? ''
  // Meals first, then any categories they made up.
  const kinds: Vibe[] = [...slots, ...vibesIn(book.recipes).slice(vibes.length)]
  const only = kinds.includes(choice) ? choice : ''
  const wanted = search.trim().toLowerCase()
  const options = book.recipes
    .filter((r) => (!only || r.vibes.includes(only)) && (!wanted || [r.title, ...r.vibes, ...r.ingredients].some((t) => t.toLowerCase().includes(wanted))))
    .sort((a, b) => (spot ? Number(b.vibes.includes(spot.slot)) - Number(a.vibes.includes(spot.slot)) : 0) || a.title.localeCompare(b.title))
  const weekRecipes = [...new Set(week.map((p) => p.recipeId))].map((id) => findRecipe(book, id)).filter((r) => r !== undefined)

  const bare = weekRecipes.filter((r) => !r.ingredients.length && ahead.some((p) => p.recipeId === r.id)).map((r) => r.title)

  /** Whether to ask what happens to the groceries that are already on the list. */
  const [isAsking, setIsAsking] = useState(false)
  function addWeek(isFresh: boolean) {
    change((b) => listPlanned(isFresh ? clearGroceries(b) : b, toList))
    setIsAsking(false)
  }
  function undoRemove(meal: PlannedMeal) {
    change((b) => {
      const back = addToPlan(b, [meal])
      return meal.isListed ? listPlanned(back, planFor(back, meal.day, meal.slot).filter((p) => p.recipeId === meal.recipeId)) : back
    })
    setRemoved(null)
  }
  function put({ recipeId, planId }: Picked, day: string, slot: Slot) {
    change((b) => (planId ? movePlanned(b, planId, day, slot) : addToPlan(b, [{ day, slot, recipeId }])))
    setNote('')
    setLanded(`${title(recipeId)}: ${longDay(day)}, ${slot}.`)
    setKnowsHow(true)
    learn('cilantro-planned')
    setRemoved(null)
    setPicked(null)
    setSpot(null)
  }
  function remove(planId: string) {
    const meal = book.plan.find((p) => p.id === planId)
    if (!meal) return
    setNote('')
    setRemoved(meal)
    change((b) => removeFromPlan(b, [planId]))
    setPicked(null)
  }
  const { grab, dragged, over, ghost } = useDrag<Picked>((item, target) => {
    // Anywhere outside the week takes a planned meal off. Between two meals, it just goes back.
    if (target === 'tray' || !target) return item.planId ? remove(item.planId) : undefined
    if (target === 'week') return
    const [day, slot] = target.split(' ')
    put(item, day, slot as Slot)
  })

  /** Fills the gaps. Doing it again swaps out only what it put there last time. */
  function fill() {
    const cleared = removeFromPlan(book, filled)
    const added = fillWeek(cleared, days, fills, wishes, shuffle)
    const next = addToPlan(cleared, added)
    change(() => next)
    setFilled(next.plan.slice(cleared.plan.length).map((p) => p.id))
    setShuffle(shuffle + 1)
    setNote(added.length ? '' : book.recipes.length ? 'Nothing to fill in. The meals you chose are taken, or nothing fits your wishes.' : 'Add a recipe or two first.')
  }
  const hasFilled = filled.some((id) => week.some((p) => p.id === id))

  function tapSlot(day: string, slot: Slot) {
    setRemoved(null)
    if (picked) return put(picked, day, slot)
    setSpot(spot?.day === day && spot.slot === slot ? null : { day, slot })
  }
  function tapOption(recipe: Recipe) {
    setRemoved(null)
    if (spot) return put({ recipeId: recipe.id }, spot.day, spot.slot)
    setPicked(picked?.recipeId === recipe.id && !picked.planId ? null : { recipeId: recipe.id })
  }
  function openSearch() {
    // Phones only bring up the keyboard if the box gets the focus within the tap itself.
    flushSync(() => setIsSearching(true))
    box.current?.focus()
  }
  function closeSearch() {
    setSearch('')
    setIsSearching(false)
    glass.current?.focus()
  }
  const isLeaving = dragged?.planId !== undefined && (!over || over === 'tray')
  const hint = picked ? `${title(picked.recipeId)}: now tap a meal.` : spot ? `${longDay(spot.day)}, ${spot.slot}: pick a dish.` : knowsHow ? '' : words.planHint

  return (
    <div className={`plan ${dragged ? 'is-dragging' : ''}`}>
      <Back to="/kitchen">{words.kitchen}</Back>
      <h1>{words.planTitle}</h1>

      <section className="tray" data-drop="tray" aria-label="Your recipes">
        <div className={`tray-top ${isSearching && !dragged && !removed ? 'is-searching' : ''} ${picked ? 'has-pick' : ''}`}>
          <p aria-live="polite">
            {dragged?.planId ? (isLeaving ? 'Let go to take it off the plan.' : 'Drag it out of the week to remove it.') : removed ? `${title(removed.recipeId)} is off the plan.` : hint}
            {removed && !dragged && <> <button className="inline" onClick={() => undoRemove(removed)}>Undo</button></>}
          </p>
          {picked?.planId && <button className="quiet" onClick={() => remove(picked.planId!)}>Remove</button>}
          {(picked || spot) && <button className="quiet" onClick={() => { setPicked(null); setSpot(null) }}>Cancel</button>}
          <div className="narrow">
            <div className={`finder ${isSearching ? 'open' : ''}`}>
              <button ref={glass} title="Search" aria-label="Search recipes" aria-expanded={isSearching} onClick={openSearch}><svg viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg></button>
              <input ref={box} type="text" inputMode="search" enterKeyHint="search" disabled={!isSearching} aria-label="Search recipes" placeholder="Search" value={search}
                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') closeSearch(); if (e.key === 'Enter') e.currentTarget.blur() }} />
              {isSearching && <button title="Close search" aria-label="Close search" onClick={closeSearch}><svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
            </div>
            <button ref={filter} className={`filter ${only && 'on'}`} title="Filter" aria-expanded={isFiltering} aria-label={only ? `Filter, showing ${only}` : 'Filter'} onClick={() => setIsFiltering(!isFiltering)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16M7 12h10M10 17h4" /></svg>{only}
            </button>
          </div>
        </div>
        {isFiltering && <div className="chips narrow-to" role="group" aria-label="Show dishes for">
          {kinds.map((s) => <button key={s} className="chip" aria-pressed={only === s} onClick={() => { setOnly(only === s ? '' : s); setIsFiltering(false); filter.current?.focus() }}>{s}</button>)}
        </div>}
        <div className="options">
          {options.map((r) => (
            <button key={r.id} className="option" aria-pressed={picked?.recipeId === r.id && !picked.planId} onClick={() => tapOption(r)}
              onPointerDown={grab({ recipeId: r.id }, !matchMedia('(min-width: 800px)').matches)}>
              <DishPicture title={r.title} recipeId={r.id} />
              <span>{r.title}</span>
            </button>
          ))}
          {!options.length && <p className="small">{book.recipes.length ? words.noMatch : 'Add a recipe first.'}</p>}
        </div>
      </section>

      <section>
        <div className="week-top">
          <button className="quiet" aria-label="Previous week" onClick={() => setStart(addDays(start, -7))}>←</button>
          <button className="quiet" aria-label="Next week" onClick={() => setStart(addDays(start, 7))}>→</button>
          <h2 aria-live="polite">{shortDay(days[0])} to {shortDay(days[6])}</h2>
          {start !== today() && <button className="quiet now" onClick={() => setStart(today())}>Today</button>}
        </div>
        <div className="week" data-drop="week">
          {days.map((day) => (
            <div key={day} className="week-day" role="group" aria-label={longDay(day)}>
              <h3 aria-current={day === today() ? 'date' : undefined}><span>{dateOf(day).toLocaleDateString(undefined, { weekday: 'short' })}</span> {dateOf(day).getDate()}</h3>
              {slots.map((slot) => {
                const drop = `${day} ${slot}`, meals = planFor(book, day, slot)
                return (
                  <div key={slot} data-drop={drop} className={`slot ${over === drop ? 'over' : ''} ${spot?.day === day && spot.slot === slot ? 'chosen' : ''} ${meals.length ? '' : 'is-empty'}`}>
                    <button className="slot-name" aria-label={`Add to ${longDay(day)}, ${slot}`} onClick={() => tapSlot(day, slot)}><span>{slot}</span><span aria-hidden>+</span></button>
                    {meals.map((p) => (
                      <button key={p.id} className="planned-dish" aria-pressed={picked?.planId === p.id} aria-label={`${title(p.recipeId)}, ${longDay(day)}, ${slot}. Move or remove`}
                        onPointerDown={grab({ recipeId: p.recipeId, planId: p.id })}
                        onClick={() => { setSpot(null); setPicked(picked?.planId === p.id ? null : { recipeId: p.recipeId, planId: p.id }) }}>
                        <DishPicture title={title(p.recipeId)} recipeId={p.recipeId} />
                        <span>{title(p.recipeId)}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <p role="status" className="sr">{landed}</p>
        {note && <p role="alert" className="small">{note}</p>}
        <Eaters recipes={weekRecipes} />
        {toList.length > 0 && (
          <button className="cut to-list" onClick={() => (book.groceries.length && !isAnyListed ? setIsAsking(true) : addWeek(false))}>
            <svg viewBox="0 0 28 28" aria-hidden><path d="M4 12h20l-2.4 11.5H6.4zM9 12l4-7.5M19 12l-4-7.5M14 14.6v6.4M10.8 17.8h6.4" /></svg>
            {isAnyListed ? words.listRest : words.listWeek}
          </button>
        )}
        <p role="status" className={!toList.length && isAnyListed ? '' : 'sr'}>{!toList.length && isAnyListed && <>{words.weekListed} <a className="inline" href="#/kitchen/groceries">See the list</a></>}</p>
        {!toList.length && bare.length > 0 && <p className="small">No ingredients to add yet for {bare.join(', ')}.</p>}
        <AskServings recipes={weekRecipes} />
        {week.length > 0 && !hasLearned('cilantro-saw-plan') && <p>Saved as you go. <a className="inline" href="#/harvest">See it in your diary</a></p>}
      </section>

      <section className="fill">
        <h2>{words.fillTitle}</h2>
        <p>{words.fillDetail}</p>
        <div className="chips" role="group" aria-label="Meals to fill">
          {slots.map((s) => <button key={s} className="chip" aria-pressed={fills.includes(s)} onClick={() => setFills(fills.includes(s) ? fills.filter((x) => x !== s) : [...fills, s])}>{s}</button>)}
        </div>
        <label>Any requests?
          <textarea rows={2} value={wishes} placeholder="Quick dinners, use up the spinach, no tofu..." onChange={(e) => setWishes(e.target.value)} />
        </label>
        <div className="actions">
          <button className="cut" disabled={!fills.length} onClick={fill}>{hasFilled ? words.replan : words.plan}</button>
          {hasFilled && <button className="quiet" onClick={() => { change((b) => removeFromPlan(b, filled)); setFilled([]) }}>Take those out</button>}
        </div>
      </section>

      {isAsking && (
        <Confirm title={words.keepTitle} detail={`${book.groceries.length === 1 ? 'There is 1 thing' : `There are ${book.groceries.length} things`} on it already${book.groceries.some((g) => g.isOwn) ? ', counting what you typed in' : ''}.`}
          keep={{ action: 'Keep', onYes: () => addWeek(false) }} action="Clear" onYes={() => addWeek(true)} onClose={() => setIsAsking(false)} />
      )}
      {dragged && <div className={`ghost ${isLeaving ? 'leaving' : ''}`} ref={ghost} aria-hidden><DishPicture title={title(dragged.recipeId)} recipeId={dragged.recipeId} /></div>}
    </div>
  )
}

const shortDay = (day: string) => dateOf(day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
