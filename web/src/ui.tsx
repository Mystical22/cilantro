import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findRecipe, rankOf, saveRecipe, timesPlanned } from './core/book'
import { addToGroceries, moreEaters } from './core/groceries'
import { missing } from './core/pantry'
import { facts, readVibe, vibesIn, type Recipe, type Vibe } from './core/recipe'
import { DishPicture } from './pictures'
import { change, useStore } from './store'
import { words } from './words'

export const go = (path: string) => { location.hash = path }

/** A window over the page: full screen on a phone, a sheet of paper on a computer. */
export function Sheet({ title, dismiss = 'Cancel', onClose, children }: {
  title: string; dismiss?: string; onClose: () => void; children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.focus()
    document.body.classList.add('locked')
    return () => document.body.classList.remove('locked')
  }, [])
  return (
    <dialog ref={dialog} tabIndex={-1} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="sheet-top">
        <h2>{title}</h2>
        <button className="quiet" onClick={onClose}>{dismiss}</button>
      </div>
      {children}
    </dialog>
  )
}

/** `keep` is a gentler choice next to the action, for when there's more than yes or no. */
export function Confirm({ title, detail, action, onYes, onClose, keep }: {
  title: string; detail: string; action: string; onYes: () => void; onClose: () => void; keep?: { action: string; onYes: () => void }
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal(); dialog.current?.focus() }, [])
  return (
    <dialog ref={dialog} tabIndex={-1} className="confirm" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <h2>{title}</h2>
      <p>{detail}</p>
      <div className="pair">
        {keep ? <button className="cut" onClick={keep.onYes}>{keep.action}</button> : <button className="quiet" onClick={onClose}>Cancel</button>}
        <button className="cut danger" onClick={onYes}>{action}</button>
      </div>
      {keep && <button className="quiet" onClick={onClose}>Cancel</button>}
    </dialog>
  )
}

/** Runs something that takes a moment and says so if it fails. */
export function useTask() {
  const [state, setState] = useState({ isBusy: false, problem: '' })
  const run = async (task: () => Promise<unknown>) => {
    setState({ isBusy: true, problem: '' })
    try {
      await task()
      setState({ isBusy: false, problem: '' })
    } catch (error) {
      setState({ isBusy: false, problem: `${words.problem} ${(error as Error).message}` })
    }
  }
  return { ...state, run }
}

export function VibePicker({ value, onChange }: { value: Vibe[]; onChange: (vibes: Vibe[]) => void }) {
  const { book } = useStore()
  // Ones added here stay on show if they're switched off again.
  const [added, setAdded] = useState(value)
  const [isAdding, setIsAdding] = useState(false)
  const all = vibesIn([...book.recipes, { vibes: added }, { vibes: value }])
  function add(text: string) {
    setIsAdding(false)
    const vibe = readVibe(text, all)
    if (!vibe) return
    setAdded([...added, vibe])
    if (!value.includes(vibe)) onChange([...value, vibe])
  }
  return (
    <div className="chips" role="group" aria-label="Vibe">
      {all.map((v) => (
        <button key={v} type="button" className="chip" aria-pressed={value.includes(v)}
          onClick={() => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}>{v}</button>
      ))}
      {isAdding ? (
        // Named so the form can still pick it up when Save is tapped halfway through.
        <input name="vibe" className="new-chip" autoFocus autoCapitalize="none" maxLength={24} aria-label={words.newVibe} placeholder={words.vibeExample}
          onBlur={(e) => add(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); add(e.currentTarget.value) }
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.currentTarget.value = ''; setIsAdding(false) }
          }} />
      ) : <button type="button" className="chip add" onClick={() => setIsAdding(true)}>+ {words.addVibe}</button>}
    </div>
  )
}

export function RecipeRow({ recipe, note }: { recipe: Recipe; note?: string }) {
  const { book } = useStore()
  const rank = rankOf(book, recipe.id)
  const detail = [recipe.restaurant, facts(recipe), recipe.cookedOn.length ? `cooked ${recipe.cookedOn.length}x` : ''].filter(Boolean).join(', ')
  return (
    <a className="row" href={`#/recipe/${recipe.id}`}>
      <DishPicture title={recipe.title} recipeId={recipe.id} />
      <span>
        <span className="row-title">{recipe.title}</span>
        {(rank || detail) && <span className="small">{[rank && `no. ${rank}`, detail].filter(Boolean).join(', ')}</span>}
        {note && <span className="row-note">{note}</span>}
      </span>
    </a>
  )
}

/** A small drawing to press. Its name shows on hover, and screen readers say it. */
export function IconButton({ name, icon, onClick }: { name: string; icon: keyof typeof icons; onClick: () => void }) {
  return (
    <button className="corner-button" data-tip={name} aria-label={name} onClick={onClick}>
      <svg viewBox="0 0 28 28" aria-hidden>{icons[icon].map((d) => <path key={d} d={d} />)}</svg>
    </button>
  )
}
const icons = {
  share: ['M8.5 12H6v12h16V12h-2.5', 'M14 17V4M9.5 8.5L14 4l4.5 4.5'],
  edit: ['M5 23l1.3-5.3L18.5 5.5l4 4L10.3 21.7z', 'M15.8 8.2l4 4'],
  remove: ['M7 9h14l-1.2 15H8.2z', 'M4.5 9h19M10.5 9V5h7v4M12 13v7M16 13v7'],
}

/** Puts what a recipe needs on the grocery list, without leaving the page. */
export function BasketButton({ recipe }: { recipe: Recipe }) {
  const { book } = useStore()
  if (!recipe.ingredients.length) return null
  const isListed = book.shopFor.includes(recipe.id)
  if (!isListed && !missing(recipe, book.pantry).length) return null
  const tip = isListed ? words.onList : words.addToList
  const basket = (
    <svg viewBox="0 0 28 28" aria-hidden>
      <path d="M4 12h20l-2.4 11.5H6.4zM9 12l4-7.5M19 12l-4-7.5" />
      <path d={isListed ? 'M10.5 17.5l2.6 2.7 4.6-5' : 'M14 14.6v6.4M10.8 17.8h6.4'} />
    </svg>
  )
  return isListed
    ? <a className="corner-button on" href="#/kitchen/groceries" data-tip={tip} aria-label={`${recipe.title}: ${tip}`}>{basket}</a>
    : <button className="corner-button" data-tip={tip} aria-label={`${tip}: ${recipe.title}`} onClick={() => change((b) => addToGroceries(b, recipe.id))}>{basket}</button>
}

/** How many people these dishes are for. */
export function Eaters({ recipes }: { recipes: Recipe[] }) {
  const { book } = useStore(), { eaters } = book
  const set = (n: number) => change((b) => ({ ...b, eaters: n }))
  return (
    <div className="eaters" role="group" aria-label="Cooking for">
      <span>Cooking for</span>
      <button className="quiet" aria-label="One less" disabled={eaters === 1} onClick={() => set(eaters - 1)}>−</button>
      <span aria-live="polite">{eaters}</span>
      <button className="quiet" aria-label="One more" disabled={eaters === 20} onClick={() => set(eaters + 1)}>+</button>
      <small role="status">{moreEaters(book, recipes.filter((r) => r.ingredients.length))}</small>
    </div>
  )
}

/** Asks how much a dish makes once it's planned for more than one meal, since one batch may be enough. */
export function AskServings({ recipes }: { recipes: Recipe[] }) {
  const { book } = useStore()
  return recipes.filter((r) => !r.makes && r.ingredients.length && timesPlanned(book, r.id) > 1).map((r) => (
    <form key={r.id} className="ask" onSubmit={(e) => {
      e.preventDefault()
      const makes = Number(new FormData(e.currentTarget).get('makes'))
      if (makes > 0) change((b) => saveRecipe(b, { ...r, makes }))
    }}>
      <label>{`${r.title} is planned ${timesPlanned(book, r.id)}x. How many servings does the recipe make?`}
        <input name="makes" type="number" min="1" max="999" required inputMode="numeric" /></label>
      <button className="cut">Save</button>
    </form>
  ))
}

/** What part of the calendar this is, with arrows to turn the page. */
export function Turn({ title, of, onMove }: { title: string; of: 'week' | 'month'; onMove: (by: number) => void }) {
  return (
    <div className="month">
      <button className="quiet" aria-label={`Previous ${of}`} onClick={() => onMove(-1)}>←</button>
      <h2 aria-live="polite">{title}</h2>
      <button className="quiet" aria-label={`Next ${of}`} onClick={() => onMove(1)}>→</button>
    </div>
  )
}

export const monthName = (month: Date) => month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

/** The name of the month, arrows, and the weekdays. */
export function MonthTop({ month, onChange }: { month: Date; onChange: (month: Date) => void }) {
  return (
    <>
      <Turn title={monthName(month)} of="month" onMove={(by) => onChange(new Date(month.getFullYear(), month.getMonth() + by, 1))} />
      <div className="weekdays" aria-hidden>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
    </>
  )
}

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return <a className="quiet back" href={`#${to}`}><span aria-hidden>←</span> {children}</a>
}

export const useRecipe = (id: string | null) => findRecipe(useStore().book, id)
