import { useState } from 'react'
import { deleteRecipe, latestPhoto, markCooked, place, rankOf, saveRecipe, undoCooked } from '../core/book'
import { answer, opponent, startRanking } from '../core/ranker'
import { scaleIngredient, sized, sizes } from '../core/scale'
import { facts, needsRecipe, shareText } from '../core/recipe'
import { usePhoto } from '../photos'
import { DishPicture, IngredientDrawing } from '../pictures'
import { drawCard, sendFile, sendText } from '../card'
import { isSample } from '../samples'
import { change, useStore } from '../store'
import { AddToList, Back, Confirm, go, Sheet, useRecipe, useTask } from '../ui'
import { summary, words } from '../words'
import { RecipeForm, TidyForm } from './Forms'
import { ScheduleButton } from './Schedule'

export function RecipePage({ id }: { id: string }) {
  const { book } = useStore()
  const recipe = useRecipe(id)
  const [open, setOpen] = useState<'' | 'edit' | 'write' | 'rank' | 'delete' | 'share'>('')
  const [note, setNote] = useState('')
  /** How things were before it was marked as cooked. */
  const [before, setBefore] = useState<Parameters<typeof undoCooked>[2]>()
  const task = useTask()
  const photo = usePhoto(latestPhoto(book, id))
  const close = () => setOpen('')
  if (!recipe) return <><Back to="/">{words.garden}</Back><p className="empty">That recipe isn't here any more.</p></>

  const rank = rankOf(book, id)
  const others = book.ranking.filter((r) => r !== id)
  /** The first recipe has nothing to compare with, so it goes straight in. */
  const startSniffTest = () => (others.length ? setOpen('rank') : change((b) => place(b, id, 0)))

  return (
    <article className="recipe">
      <Back to={recipe.shelf === 'mine' ? '/' : '/seedlings'}>{words[recipe.shelf]}</Back>
      <header>
        <div className="hero-dish"><DishPicture title={recipe.title} recipeId={id} alt={recipe.title} /></div>
        <h1>{recipe.title}</h1>
        <p className="small">{summary(rank, recipe.cookedOn.length, recipe.shelf === 'wantToTry')}</p>
        {(recipe.restaurant || facts(recipe)) && (
          <p className="small">{[recipe.restaurant && `from ${recipe.restaurant}`, facts(recipe)].filter(Boolean).join(', ')}</p>
        )}
        <div className="actions">
          {recipe.link && <a className="quiet" href={recipe.link} target="_blank" rel="noreferrer">{recipe.source === 'instagram' ? 'Watch the reel' : 'Open the link'}</a>}
          <ScheduleButton recipe={recipe} />
          <AddToList recipe={recipe} />
          <button className="quiet" onClick={() => setOpen('share')}>Share</button>
          <button className="quiet" onClick={() => setOpen('edit')}>Edit</button>
          <button className="quiet" onClick={() => setOpen('delete')}>Delete</button>
          {!latestPhoto(book, id) && !isSample(recipe) && (
            <button className="quiet" onClick={() => change((b) => saveRecipe(b, { ...recipe, look: recipe.look + 1 }))}>{words.repaint}</button>
          )}
        </div>
      </header>

      {needsRecipe(recipe) && <button className="cut" onClick={() => setOpen('write')}>{words.writeUp}</button>}
        {recipe.ingredients.length > 0 && (
          <section className="ingredients">
            <h2>Ingredients</h2>
            <div className="switch sizes" role="group" aria-label="How much to make">
              {sizes.map((size) => <button key={size} aria-pressed={recipe.size === size} onClick={() => change((b) => saveRecipe(b, { ...recipe, size }))}>{words.sizes[size]}</button>)}
            </div>
            {recipe.size !== 1 && <p className="small">{words.resized}</p>}
            <ul>{recipe.ingredients.map((x, i) => <li key={i}><IngredientDrawing of={x} />{scaleIngredient(x, recipe.size)}</li>)}</ul>
          </section>
        )}
        {recipe.steps.length > 0 && (
          <section className="steps"><h2>Steps</h2><ol>{recipe.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></section>
        )}
      {recipe.notes && <section className="side"><h2>Notes</h2><p className="notes">{recipe.notes}</p></section>}

      <div className="end">
        <button className="cut" onClick={() => {
          setBefore({ shelf: recipe.shelf, wasRanked: rank !== null })
          change((b) => markCooked(b, id))
          setNote('Marked as cooked today.')
          if (!rank) startSniffTest()
        }}>{words.cooked}</button>
        {recipe.cookedOn.length > 0 && (!rank || others.length > 0) && (
          <button className="quiet" onClick={startSniffTest}>{rank ? words.rankAgain : words.rank}</button>
        )}
        <div className="actions undo">
          <p role="status" className="small">{note}</p>
          {before && <button className="quiet" onClick={() => {
            change((b) => undoCooked(b, id, before))
            setBefore(undefined)
            setNote('Undone.')
          }}>Undo</button>}
        </div>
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
              if ((await sendText(shareText(sized(recipe)))) === 'copied') { setBefore(undefined); setNote('Copied, ready to paste.') }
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
