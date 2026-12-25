import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findRecipe, rankOf } from './core/book'
import { facts, vibes, type Recipe, type Vibe } from './core/recipe'
import { useStore } from './store'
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

export function Confirm({ title, detail, action, onYes, onClose }: {
  title: string; detail: string; action: string; onYes: () => void; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal(); dialog.current?.focus() }, [])
  return (
    <dialog ref={dialog} tabIndex={-1} className="confirm paper" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <h2>{title}</h2>
      <p>{detail}</p>
      <div className="pair">
        <button className="quiet" onClick={onClose}>Cancel</button>
        <button className="cut danger" onClick={onYes}>{action}</button>
      </div>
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
  return (
    <div className="chips" role="group" aria-label="Vibe">
      {vibes.map((v) => (
        <button key={v} type="button" className="chip" aria-pressed={value.includes(v)}
          onClick={() => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}>{v}</button>
      ))}
    </div>
  )
}

export function RecipeRow({ recipe, note }: { recipe: Recipe; note?: string }) {
  const { book } = useStore()
  const rank = rankOf(book, recipe.id)
  const detail = [recipe.restaurant, facts(recipe), recipe.cookedOn.length ? `cooked ${recipe.cookedOn.length}x` : ''].filter(Boolean).join(', ')
  return (
    <a className="row paper" href={`#/recipe/${recipe.id}`}>
      {rank && <span className="rank"><span className="sr">Ranked number </span>{rank}</span>}
      <span>
        <span className="row-title">{recipe.title}</span>
        {detail && <span className="label">{detail}</span>}
        {note && <span className="row-note">{note}</span>}
      </span>
    </a>
  )
}

export function RecipeRows({ recipes }: { recipes: Recipe[] }) {
  return <div className="rows">{recipes.map((r) => <RecipeRow key={r.id} recipe={r} />)}</div>
}

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return <a className="quiet back" href={`#${to}`}><span aria-hidden>←</span> {children}</a>
}

export const useRecipe = (id: string | null) => findRecipe(useStore().book, id)
