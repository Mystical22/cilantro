import { useRef, useState } from 'react'
import { deleteMeal, earlierPhotos, findRecipe, isPhotoUsed, logMeal, mealsOn, planOn, saveRecipe, type Meal } from '../core/book'
import { addDays, dateOf, longDay, monthGrid, today, weekName, weekOf } from '../core/days'
import { nutrients, summarize } from '../core/nutrition'
import { newId, newRecipe } from '../core/recipe'
import { CutOut, isCutOut, openPhoto, save as savedPicture } from '../CutOut'
import { deletePhoto, savePhoto, usePhoto } from '../photos'
import { DishPicture } from '../pictures'
import { change, useStore } from '../store'
import { AskServings, Confirm, monthName, MonthTop, RecipeRow, Sheet, Turn, useTask } from '../ui'
import { words } from '../words'

export function Harvest() {
  const { book } = useStore()
  const [day, setDay] = useState(today)
  const [month, setMonth] = useState(() => new Date(dateOf(today()).setDate(1)))
  const [view, setView] = useState<'week' | 'month'>('month')
  const [isLogging, setIsLogging] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [deleting, setDeleting] = useState<Meal>()
  const details = useRef<HTMLElement>(null)

  const meals = mealsOn(book, day), plan = planOn(book, day)
  const monthDays = monthGrid(month.getFullYear(), month.getMonth())
  /** The same days stay in sight when the view changes. */
  function show(next: 'week' | 'month') {
    if (next === 'month') setMonth(new Date(dateOf(day).getFullYear(), dateOf(day).getMonth(), 1))
    else if (!monthDays.includes(day)) setDay(monthDays.find((d) => d !== null)!)
    setView(next)
  }
  function on(d: string) {
    const eaten = mealsOn(book, d), planned = planOn(book, d).map((p) => ({ ...p, photo: null, title: findRecipe(book, p.recipeId)?.title ?? '' }))
    const about = [eaten.map((m) => m.title).join(', '), planned.length && `planned: ${planned.map((p) => p.title).join(', ')}`].filter(Boolean).join(', ')
    const button = { 'aria-pressed': d === day, 'aria-current': d === today() ? 'date' as const : undefined, 'aria-label': `${longDay(d)}${about && `, ${about}`}`, onClick: () => pick(d) }
    return { button, shown: eaten.length ? eaten : planned, isPlanned: !eaten.length }
  }
  function pick(d: string) {
    setDay(d)
    if (!matchMedia('(min-width: 1100px)').matches) details.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <>
      <h1 className="sr">{words.harvest}</h1>
      <div className="harvest">
        <section className="calendar" aria-label="Calendar">
          <div className="views">
            <div className="switch" role="group" aria-label="View">
              {(['week', 'month'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => show(v)}>{v === 'week' ? 'Week' : 'Month'}</button>)}
            </div>
            <button className="quiet" onClick={() => setIsAdding(true)}>{words.nutrition}</button>
          </div>
          {view === 'week' && <>
            <Turn title={weekName(day)} of="week" onMove={(by) => setDay(addDays(day, by * 7))} />
            <div className="log-week">
              {weekOf(day).map((d) => {
                const { button, shown, isPlanned } = on(d)
                return (
                  <button key={d} {...button} className={isPlanned ? 'planned' : ''}>
                    <span className="week-date">{dateOf(d).toLocaleDateString(undefined, { weekday: 'short' })} <b>{dateOf(d).getDate()}</b></span>
                    <span className="dishes">{shown.map((m) => <span key={m.id}><DishPicture title={m.title} recipeId={m.recipeId} photo={m.photo} />{m.title}</span>)}</span>
                  </button>
                )
              })}
            </div>
          </>}
          {view === 'month' && <><MonthTop month={month} onChange={setMonth} />
          <div className="days">
            {monthDays.map((d, i) => {
              if (!d) return <span key={i} className="blank" />
              const { button, shown, isPlanned } = on(d)
              return (
                <button key={d} {...button} className={isPlanned ? 'planned' : ''}>
                  <span className="date">{dateOf(d).getDate()}</span>
                  {shown.length > 0 && (
                    <span className={`plates of-${Math.min(3, shown.length)}`}>
                      {shown.slice(0, 3).map((m) => <DishPicture key={m.id} title={m.title} recipeId={m.recipeId} photo={m.photo} />)}
                    </span>
                  )}
                  {shown.length > 3 && <span className="more">+{shown.length - 3}</span>}
                </button>
              )
            })}
          </div></>}
        </section>
        <section className="day" ref={details}>
          <h2>{longDay(day)}</h2>
          {meals.map((m) => (
            <div key={m.id} className="meal">
              <DishPicture title={m.title} recipeId={m.recipeId} photo={m.photo} alt={m.title} />
              {m.recipeId ? <a className="row-title" href={`#/recipe/${m.recipeId}`}>{m.title}</a> : <span className="row-title">{m.title}</span>}
              <button className="quiet" aria-label={`Delete ${m.title}`} onClick={() => setDeleting(m)}>Delete</button>
            </div>
          ))}
          {!meals.length && !plan.length && <p>{words.noMeals}</p>}
          <button className="cut" onClick={() => setIsLogging(true)}>{words.logMeal}</button>
          {plan.length > 0 && <h3>Planned</h3>}
          <div className="rows">{plan.map((p) => {
            const recipe = findRecipe(book, p.recipeId)
            return recipe && (
              <div key={p.id}>
                <RecipeRow recipe={recipe} note={p.slot} />
                <button className="quiet" aria-label={`Remove ${recipe.title} from plan`}
                  onClick={() => change((b) => ({ ...b, plan: b.plan.filter((x) => x.id !== p.id) }))}>Remove from plan</button>
              </div>
            )
          })}</div>
        </section>
      </div>
      {isAdding && <NutritionSummary period={view === 'week' ? weekName(day) : monthName(month)}
        days={view === 'week' ? weekOf(day) : monthDays.filter((d) => d !== null)} onClose={() => setIsAdding(false)} />}
      {isLogging && <LogMeal day={day} onClose={(logged) => {
        setIsLogging(false)
        if (!logged) return
        setDay(logged)
        setMonth(new Date(dateOf(logged).getFullYear(), dateOf(logged).getMonth(), 1))
      }} />}
      {deleting && (
        <Confirm title={words.deleteMeal} detail="It comes off your calendar for good. The recipe stays." action="Delete"
          onClose={() => setDeleting(undefined)} onYes={() => {
            const { id, photo } = deleting
            const isLast = photo !== null && !isPhotoUsed(deleteMeal(book, id), photo)
            change((b) => deleteMeal(b, id))
            if (isLast) deletePhoto(photo).catch(() => {})
            setDeleting(undefined)
          }} />
      )}
    </>
  )
}

function NutritionSummary({ period, days, onClose }: { period: string; days: string[]; onClose: () => void }) {
  const { book } = useStore()
  const sum = summarize(book, days)
  const show = (n: typeof nutrients[number], by: number) => `${Math.round(sum.total[n] / by).toLocaleString()}${n === 'calories' ? '' : ' g'}`
  return (
    <Sheet title={words.nutrition} dismiss="Done" onClose={onClose}>
      <div className="nutrition">
        <h3>{period}</h3>
        {sum.counted > 0 ? <>
          <p className="big"><b>{show('calories', sum.days)}</b> calories a day, on average</p>
          <table>
            <thead><tr><th><span className="sr">Nutrient</span></th><th scope="col">Per day</th><th scope="col">Total</th></tr></thead>
            <tbody>{nutrients.map((n) => <tr key={n}><th scope="row">{n[0].toUpperCase() + n.slice(1)}</th><td>{show(n, sum.days)}</td><td>{show(n, 1)}</td></tr>)}</tbody>
          </table>
          <p className="small">From {sum.counted} {sum.counted === 1 ? 'meal' : 'meals'} on {sum.days} {sum.days === 1 ? 'day' : 'days'}. {words.nutritionNote} {sum.isRough && words.nutritionPortions}</p>
        </> : !sum.noServings.length && <p>{words.nutritionEmpty}</p>}
        {sum.noServings.length > 0 && <p>{words.nutritionServings}</p>}
        <AskServings recipes={sum.noServings} needed />
        {sum.notCounted.length > 0 && <p className="small">Not counted, no ingredients to go by: {sum.notCounted.join(', ')}.</p>}
        {sum.unknown.length > 0 && <p className="small">Left out, not sure what's in them: {sum.unknown.join(', ')}.</p>}
      </div>
    </Sheet>
  )
}

function Earlier({ id, isPicked, onPick }: { id: string; isPicked: boolean; onPick: () => void }) {
  const { book } = useStore()
  const photo = usePhoto(id)
  const meal = book.meals.find((m) => m.photo === id)
  return (
    <button type="button" aria-pressed={isPicked} aria-label={`Use the picture of ${meal?.title}`} onClick={onPick}>
      {photo && <img src={photo} alt="" />}
    </button>
  )
}

function LogMeal({ day: start, onClose }: { day: string; onClose: (logged?: string) => void }) {
  const { book } = useStore()
  const [day, setDay] = useState(start)
  const [photo, setPhoto] = useState<HTMLCanvasElement>()
  const [isReady, setIsReady] = useState(false)
  const [earlier, setEarlier] = useState<string | null>(null)
  const result = useRef<HTMLCanvasElement>(null)
  // What's planned for the day is the best guess.
  const [recipeId, setRecipeId] = useState(planOn(book, start)[0]?.recipeId ?? '')
  const [title, setTitle] = useState('')
  const [addsRecipe, setAddsRecipe] = useState(true)
  const task = useTask()
  const recipes = [...book.recipes].sort((a, b) => b.cookedOn.length - a.cookedOn.length || a.title.localeCompare(b.title))
  const name = findRecipe(book, recipeId)?.title ?? title.trim()
  const photos = earlierPhotos(book, recipeId || null)

  const open = (file: Blob) => task.run(async () => {
    const opened = await openPhoto(file)
    setEarlier(null)
    result.current = opened
    setIsReady(isCutOut(opened))
    setPhoto(opened)
  })
  const save = () => task.run(async () => {
    const photoId = photo ? await savePhoto(savedPicture(result.current ?? photo)) : earlier
    change((b) => {
      let next = b, id: string | null = recipeId || null
      if (!id && addsRecipe) {
        const recipe = newRecipe({ title: name })
        next = saveRecipe(b, recipe)
        id = recipe.id
      }
      return logMeal(next, { id: newId(), day, title: name, recipeId: id, photo: photoId })
    })
    onClose(day)
  })

  return (
    <Sheet title={words.logMeal} onClose={() => onClose()}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}
        onPaste={(e) => { const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/')); if (file) { e.preventDefault(); open(file) } }}>
        {photo && (isReady
          ? <img className="ready" src={photo.toDataURL()} alt="Your dish" />
          : <CutOut photo={photo} onChange={(cut) => { result.current = cut }} />)}
        <label className="file cut">{photo ? 'Change the photo' : 'Add a photo'}
          <input type="file" accept="image/*" onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) open(file)
          }} />
        </label>
        {photos.length > 0 && !photo && (
          <fieldset>
            <legend>{words.earlier}</legend>
            <div className="earlier">
              {photos.map((id) => <Earlier key={id} id={id} isPicked={earlier === id} onPick={() => setEarlier(earlier === id ? null : id)} />)}
            </div>
          </fieldset>
        )}
        <label>Dish
          <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
            <option value="">Something new</option>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
        {!recipeId && <>
          <label>Name of the dish<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="tick"><input type="checkbox" checked={addsRecipe} onChange={(e) => setAddsRecipe(e.target.checked)} /><span>Add it to my recipes</span></label>
        </>}
        <label>Day<input type="date" required value={day} max={addDays(today(), 366)} onChange={(e) => setDay(e.target.value)} /></label>
        {!photo && !earlier && <p className="small">{words.noPhoto}</p>}
        <div className="sheet-end">
          {task.problem && <p role="alert">{task.problem}</p>}
          <button className="cut" disabled={!name || !day || task.isBusy}>Save</button>
        </div>
      </form>
    </Sheet>
  )
}
