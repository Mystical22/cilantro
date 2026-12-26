import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { deleteRecipe, latestPhoto, markCooked, nextPlanned, place, rankOf, saveRecipe, undoCooked } from '../core/book'
import { answer, opponent, startRanking } from '../core/ranker'
import { missing } from '../core/pantry'
import { scaleIngredient, sized, sizes } from '../core/scale'
import { facts, needsRecipe, shareText } from '../core/recipe'
import { useSteps } from '../cooking'
import { leaf } from '../paint/sprig.js'
import { usePhoto } from '../photos'
import { DishPicture, IngredientDrawing } from '../pictures'
import { drawCard, sendFile, sendText } from '../card'
import { isSample } from '../samples'
import { change, useStore } from '../store'
import { Back, BasketButton, Confirm, go, IconButton, Sheet, useRecipe, useTask } from '../ui'
import { summary, words } from '../words'
import { RecipeForm, TidyForm } from './Forms'
import { plannedFor, ScheduleButton } from './Schedule'

/** Where each leaf flies when something's been cooked: across, up, how far it turns, and when it leaves. */
const flights = [[-118, -58, -150, 60], [-78, -92, -90, 0], [-34, -74, 70, 90], [8, -108, -40, 30], [46, -70, 110, 110], [84, -96, 60, 10], [122, -54, 170, 70]]

export function RecipePage({ id }: { id: string }) {
  const { book } = useStore()
  const recipe = useRecipe(id)
  const [open, setOpen] = useState<'' | 'edit' | 'write' | 'rank' | 'delete' | 'share'>('')
  const [note, setNote] = useState('')
  /** How things were before it was marked as cooked. */
  const [before, setBefore] = useState<Parameters<typeof undoCooked>[2]>()
  const [hasUndone, setHasUndone] = useState(false)
  const [done, setDone] = useSteps(id)
  /** What was crossed off before cooking cleared it, in case that's undone. */
  const wasDone = useRef<string[]>([])
  const soon = useRef(0)
  useEffect(() => () => clearTimeout(soon.current), [])
  const task = useTask()
  const photo = usePhoto(latestPhoto(book, id))
  const close = () => setOpen('')
  if (!recipe) return <><Back to="/">{words.garden}</Back><p className="empty">That recipe isn't here any more.</p></>

  const rank = rankOf(book, id), next = nextPlanned(book, id)
  const hasAll = !book.shopFor.includes(id) && !missing(recipe, book.pantry).length
  const others = book.ranking.filter((r) => r !== id)
  /** The first recipe has nothing to compare with, so it goes straight in. */
  const startSniffTest = () => (others.length ? setOpen('rank') : change((b) => place(b, id, 0)))

  return (
    <article className="recipe">
      <div className="page-top">
        <Back to={recipe.shelf === 'mine' ? '/' : '/seedlings'}>{words[recipe.shelf]}</Back>
        <div className="icons">
          <ScheduleButton recipe={recipe} />
          <BasketButton recipe={recipe} />
          <IconButton name="Share" icon="share" onClick={() => setOpen('share')} />
          <IconButton name="Edit" icon="edit" onClick={() => setOpen('edit')} />
          <IconButton name="Delete" icon="remove" onClick={() => setOpen('delete')} />
        </div>
      </div>
      <header>
        {latestPhoto(book, id) || isSample(recipe)
          ? <div className="hero-dish"><DishPicture title={recipe.title} recipeId={id} alt={recipe.title} /></div>
          : (
            <button className="hero-dish" title={words.repaint} aria-label={`${recipe.title}: ${words.repaint}`} onClick={() => change((b) => saveRecipe(b, { ...recipe, look: recipe.look + 1 }))}>
              <DishPicture title={recipe.title} recipeId={id} />
            </button>
          )}
        <h1>{recipe.title}</h1>
        <div className="small">
          <p>{summary(rank, recipe.cookedOn.length, recipe.shelf === 'wantToTry')}</p>
          {(recipe.restaurant || facts(recipe)) && <p>{[recipe.restaurant && `from ${recipe.restaurant}`, facts(recipe)].filter(Boolean).join(', ')}</p>}
          {next && <p>{plannedFor(next.day)}</p>}
        </div>
        {recipe.link && <a className="quiet" href={recipe.link} target="_blank" rel="noreferrer">{recipe.source === 'instagram' ? 'Watch the reel' : 'Open the link'}</a>}
      </header>

      {needsRecipe(recipe) && <button className="cut" onClick={() => setOpen('write')}>{words.writeUp}</button>}
        {recipe.ingredients.length > 0 && (
          <section className="ingredients">
            <div className="ingredients-top">
              <h2>Ingredients</h2>
              <div className="switch sizes" role="group" aria-label="How much to make">
                {sizes.map((size) => <button key={size} aria-label={words.sizes[size][1]} title={words.sizes[size][1]} aria-pressed={recipe.size === size} onClick={() => change((b) => saveRecipe(b, { ...recipe, size }))}>{words.sizes[size][0]}</button>)}
              </div>
              {hasAll && <span className="small">{words.haveAll}</span>}
            </div>
            {recipe.size !== 1 && <p className="small">{words.resized}</p>}
            <ul>{recipe.ingredients.map((x, i) => <li key={i}><IngredientDrawing of={x} />{scaleIngredient(x, recipe.size)}</li>)}</ul>
          </section>
        )}
        {recipe.steps.length > 0 && (
          <section className="steps">
            <div className="steps-top">
              <h2>Steps</h2>
              {done.length > 0 && <button className="quiet" onClick={() => setDone([])}>Start over</button>}
            </div>
            <ol>{recipe.steps.map((x, i) => {
              const step = `${i + 1}. ${x}`
              return (
                <li key={i}><label>
                  <input type="checkbox" checked={done.includes(step)} onChange={(e) => setDone(e.target.checked ? [...done, step] : done.filter((d) => d !== step))} />
                  <b>{i + 1}.</b><p><span>{x}</span></p>
                </label></li>
              )
            })}</ol>
          </section>
        )}
      {recipe.notes && <section className="side"><h2>Notes</h2><p className="notes">{recipe.notes}</p></section>}

      <div className="end">
        <div className="batch">
          {before ? <>
            <div className="leaves" aria-hidden>
              {flights.map(([x, y, turn, wait], i) => (
                <span key={i} style={{ '--x': `${x}px`, '--y': `${y}px`, '--turn': `${turn}deg`, animationDelay: `${wait}ms` } as CSSProperties} dangerouslySetInnerHTML={{ __html: leaf(i * 50 - 150) }} />
              ))}
            </div>
            <div className="cut cooked">
              <span role="status">{words.cookedToday}</span>
              <button onClick={() => {
                clearTimeout(soon.current)
                change((b) => undoCooked(b, id, before))
                setBefore(undefined)
                setDone(wasDone.current)
                setHasUndone(true)
              }}>Undo</button>
            </div>
          </> : (
            <button className={`cut ${hasUndone ? 'undone' : ''}`} onClick={() => {
              setBefore({ shelf: recipe.shelf, wasRanked: rank !== null })
              change((b) => markCooked(b, id))
              wasDone.current = done
              setDone([])
              // The leaves get a moment before the question comes up.
              if (!rank) soon.current = window.setTimeout(startSniffTest, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000)
            }}>{words.cooked}</button>
          )}
        </div>
        {recipe.cookedOn.length > 0 && (!rank || others.length > 0) && (
          <button className="quiet" onClick={startSniffTest}>{rank ? words.rankAgain : words.rank}</button>
        )}
        <p role="status" className="small">{note}</p>
      </div>

      {open === 'edit' && <RecipeForm recipe={recipe} title="Edit recipe" onClose={close} />}
      {open === 'write' && <TidyForm into={recipe} onClose={close} />}
      {open === 'rank' && <SniffTest id={id} title={recipe.title} ranked={others} onClose={close} />}
      {open === 'delete' && (
        <Confirm title={words.deleteRecipe} detail="It will be deleted for good." action="Delete" onClose={close}
          onYes={() => { go(recipe.shelf === 'mine' ? '/' : '/seedlings'); change((b) => deleteRecipe(b, id)) }} />
      )}
      {open === 'share' && (
        <Sheet title="Share" onClose={close}>
          <div className="rows">
            <button className="cut" disabled={task.isBusy} onClick={() => task.run(async () => { await sendFile(await drawCard(sized(recipe), photo)); close() })}>Send as a card</button>
            <button className="cut" disabled={task.isBusy} onClick={() => task.run(async () => {
              if ((await sendText(shareText(sized(recipe)))) === 'copied') setNote('Copied, ready to paste.')
              close()
            })}>Send as text</button>
            {task.problem && <p role="alert">{task.problem}</p>}
          </div>
        </Sheet>
      )}
    </article>
  )
}

/** Asks which of two recipes was better until this one has a place in the ranking. */
function SniffTest({ id, title, ranked, onClose }: { id: string; title: string; ranked: string[]; onClose: () => void }) {
  const [ranker, setRanker] = useState(() => startRanking(ranked))
  const other = useRecipe(opponent(ranker))
  function pick(newOneIsBetter: boolean) {
    const next = answer(ranker, newOneIsBetter)
    if (opponent(next)) return setRanker(next)
    change((b) => place(b, id, next.low))
    onClose()
  }
  return (
    <Sheet title={words.compare} dismiss={words.skip} onClose={onClose}>
      <div className="sniff">
        <button onClick={() => pick(true)}><DishPicture title={title} recipeId={id} />{title}</button>
        <span className="small">or</span>
        <button onClick={() => pick(false)}>{other && <DishPicture title={other.title} recipeId={other.id} />}{other?.title}</button>
      </div>
    </Sheet>
  )
}
