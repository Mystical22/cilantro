import { useState } from 'react'
import { deleteMeal, findRecipe, logMeal, mealsOn, planOn, saveRecipe, type Meal } from '../core/book'
import { dateOf, longDay, monthGrid, today } from '../core/days'
import { newId, newRecipe } from '../core/recipe'
import { deletePhoto, savePhoto, shrink, usePhoto } from '../photos'
import { change, useStore } from '../store'
import { Confirm, RecipeRow, Sheet, useTask } from '../ui'
import { words } from '../words'

export function Harvest() {
  const { book } = useStore()
  const [day, setDay] = useState(today)
  const [month, setMonth] = useState(() => new Date(dateOf(today()).setDate(1)))
  const [isLogging, setIsLogging] = useState(false)
  const [deleting, setDeleting] = useState<Meal>()

  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))
  const meals = mealsOn(book, day), plan = planOn(book, day)
  return (
    <>
      <h1>{words.harvest}</h1>
      <div className="harvest">
        <section className="calendar" aria-label="Calendar">
          <div className="month">
            <button className="quiet" aria-label="Previous month" onClick={() => move(-1)}>←</button>
            <h2 aria-live="polite">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <button className="quiet" aria-label="Next month" onClick={() => move(1)}>→</button>
          </div>
          <div className="days">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="label" aria-hidden>{d}</span>)}
            {monthGrid(month.getFullYear(), month.getMonth()).map((d, i) => {
              if (!d) return <span key={i} />
              const eaten = mealsOn(book, d).length, planned = planOn(book, d).length
              const about = [eaten && `${eaten} logged`, planned && `${planned} planned`].filter(Boolean).join(', ')
              return (
                <button key={d} aria-pressed={d === day} aria-current={d === today() ? 'date' : undefined}
                  aria-label={`${longDay(d)}${about && `, ${about}`}`} onClick={() => setDay(d)}>
                  {dateOf(d).getDate()}
                  <span className="dots" aria-hidden>{eaten > 0 && <i className="eaten" />}{planned > 0 && <i />}</span>
                </button>
              )
            })}
          </div>
          <p className="label key"><i className="eaten" /> logged <i /> planned</p>
        </section>
        <section>
          <h2>{longDay(day)}</h2>
          <button className="cut" onClick={() => setIsLogging(true)}>{words.logMeal}</button>
          {!meals.length && !plan.length && <p className="empty">{words.noMeals}</p>}
          <div className="rows">
            {meals.map((m) => <MealCard key={m.id} meal={m} onDelete={() => setDeleting(m)} />)}
          </div>
          {plan.length > 0 && <h3>Planned</h3>}
          <div className="rows">{plan.map((p) => {
            const recipe = findRecipe(book, p.recipeId)
            return recipe && (
              <div key={p.id}>
                <RecipeRow recipe={recipe} />
                <button className="quiet" aria-label={`Remove ${recipe.title} from plan`}
                  onClick={() => change((b) => ({ ...b, plan: b.plan.filter((x) => x.id !== p.id) }))}>Remove from plan</button>
              </div>
            )
          })}</div>
        </section>
      </div>
      {isLogging && <LogMeal day={day} onClose={() => setIsLogging(false)} />}
      {deleting && (
        <Confirm title={words.deleteMeal} detail="The meal and its photo will be gone for good. The recipe stays." action="Delete"
          onClose={() => setDeleting(undefined)} onYes={() => {
            change((b) => deleteMeal(b, deleting.id))
            if (deleting.photo) deletePhoto(deleting.photo).catch(() => {})
            setDeleting(undefined)
          }} />
      )}
    </>
  )
}

function MealCard({ meal, onDelete }: { meal: Meal; onDelete: () => void }) {
  const photo = usePhoto(meal.photo)
  return (
    <div className="meal paper">
      {photo && <img src={photo} alt={meal.title} />}
      <div>
        {meal.recipeId ? <a className="row-title" href={`#/recipe/${meal.recipeId}`}>{meal.title}</a> : <span className="row-title">{meal.title}</span>}
        <button className="quiet" aria-label={`Delete ${meal.title}`} onClick={onDelete}>Delete</button>
      </div>
    </div>
  )
}

function LogMeal({ day: start, onClose }: { day: string; onClose: () => void }) {
  const { book } = useStore()
  const [day, setDay] = useState(start)
  const [photo, setPhoto] = useState('')
  // What's planned for the day is the best guess, then what's cooked most.
  const planned = planOn(book, start)[0]?.recipeId ?? ''
  const [recipeId, setRecipeId] = useState(planned)
  const [title, setTitle] = useState('')
  const [addsRecipe, setAddsRecipe] = useState(true)
  const task = useTask()
  const recipes = [...book.recipes].sort((a, b) => b.cookedOn.length - a.cookedOn.length || a.title.localeCompare(b.title))
  const name = findRecipe(book, recipeId)?.title ?? title.trim()

  const save = () => task.run(async () => {
    const photoId = photo ? await savePhoto(photo) : null
    change((b) => {
      let next = b, id: string | null = recipeId || null
      if (!id && addsRecipe) {
        const recipe = newRecipe({ title: name })
        next = saveRecipe(b, recipe)
        id = recipe.id
      }
      return logMeal(next, { id: newId(), day, title: name, recipeId: id, photo: photoId })
    })
    onClose()
  })

  return (
    <Sheet title={words.logMeal} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save() }}>
        {photo && <img className="preview" src={photo} alt="Your meal" />}
        <label className="file cut">{photo ? 'Change the photo' : 'Add a photo'}
          <input type="file" accept="image/*" onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) task.run(async () => setPhoto(await shrink(file)))
          }} />
        </label>
        <label>Dish
          <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
            <option value="">Something new</option>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
        {!recipeId && <>
          <label>Name of the dish<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="tick"><input type="checkbox" checked={addsRecipe} onChange={(e) => setAddsRecipe(e.target.checked)} /><span>Add it to my bunch</span></label>
        </>}
        <label>Day<input type="date" required value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <div className="sheet-end">
          {task.problem && <p role="alert">{task.problem}</p>}
          <button className="cut" disabled={!name || !day || task.isBusy}>Save</button>
        </div>
      </form>
    </Sheet>
  )
}
