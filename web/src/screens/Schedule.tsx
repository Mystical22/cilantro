import { useState } from 'react'
import { addToPlan, findRecipe, mealsOn, nextPlanned, planFor, planOn, slots, type Slot } from '../core/book'
import { dateOf, longDay, monthGrid, today } from '../core/days'
import type { Recipe } from '../core/recipe'
import { DishPicture } from '../pictures'
import { change, useStore } from '../store'
import { MonthTop, Sheet } from '../ui'
import { words } from '../words'

/** A calendar for choosing when to cook something. */
function ScheduleSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const { book } = useStore()
  const [month, setMonth] = useState(() => new Date(dateOf(today()).setDate(1)))
  const [day, setDay] = useState('')
  const [slot, setSlot] = useState<Slot>(slots.findLast((s) => recipe.vibes.includes(s)) ?? 'dinner')
  const isTaken = day !== '' && planFor(book, day, slot).some((p) => p.recipeId === recipe.id)

  return (
    <Sheet title={recipe.title} onClose={onClose}>
      <div className="schedule">
        <MonthTop month={month} onChange={setMonth} />
        <div className="days">
          {monthGrid(month.getFullYear(), month.getMonth()).map((d, i) => {
            if (!d) return <span key={i} className="blank" />
            const there = [...mealsOn(book, d), ...planOn(book, d).map((p) => ({ ...p, title: findRecipe(book, p.recipeId)?.title ?? '' }))]
            return (
              <button key={d} disabled={d < today()} aria-pressed={d === day} aria-current={d === today() ? 'date' : undefined}
                aria-label={`${longDay(d)}${there.length ? `, already has ${there.map((m) => m.title).join(', ')}` : ''}`} onClick={() => setDay(d)}>
                <span className="date">{dateOf(d).getDate()}</span>
                {there[0] && <DishPicture title={there[0].title} recipeId={there[0].recipeId} />}
                {there.length > 1 && <span className="more">+{there.length - 1}</span>}
              </button>
            )
          })}
        </div>
        <div className="switch" role="group" aria-label="Meal">
          {slots.map((s) => <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)}>{s}</button>)}
        </div>
      </div>
      <div className="sheet-end">
        <button className="cut" disabled={!day || isTaken} onClick={() => { change((b) => addToPlan(b, [{ day, slot, recipeId: recipe.id }])); onClose() }}>
          {!day ? words.pickDay : isTaken ? 'Already planned then' : `${words.schedule} for ${shortDay(day)}`}
        </button>
      </div>
    </Sheet>
  )
}

const shortDay = (day: string) => dateOf(day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

/** Opens the calendar. On a recipe card it's a small calendar, and its name shows on hover. */
export function ScheduleButton({ recipe, isSmall = false }: { recipe: Recipe; isSmall?: boolean }) {
  const { book } = useStore()
  const [isOpen, setIsOpen] = useState(false)
  const next = nextPlanned(book, recipe.id)
  const tip = next ? `Planned for ${shortDay(next.day)}` : words.schedule
  return (
    <>
      {isSmall ? (
        <button className={`corner-button ${next ? 'on' : ''}`} data-tip={tip} aria-label={`${recipe.title}: ${tip}`} onClick={() => setIsOpen(true)}>
          <svg viewBox="0 0 28 28" aria-hidden>
            <path d="M5 7.5h18v16H5zM5 12.5h18M10 4.5v5M18 4.5v5" />
            <path d={next ? 'M10.8 17.8l2.3 2.4 4.2-4.6' : 'M14 15v5.6M11.2 17.8h5.6'} />
          </svg>
        </button>
      ) : <button className={`quiet ${next ? 'on-list' : ''}`} onClick={() => setIsOpen(true)}>{tip}</button>}
      {isOpen && <ScheduleSheet recipe={recipe} onClose={() => setIsOpen(false)} />}
    </>
  )
}
