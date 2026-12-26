import { useEffect, useState } from 'react'
import { saveRecipe } from '../core/book'
import { entries, newRecipe, sourceOf, videoIdIn, webLink, type Recipe } from '../core/recipe'
import { tidy } from '../core/tidy'
import { change } from '../store'
import { go, Sheet, VibePicker } from '../ui'
import { lookUpVideo, type Video } from '../video'
import { words } from '../words'

export function RecipeForm({ recipe, title, onClose }: { recipe: Recipe; title: string; onClose: (saved?: Recipe) => void }) {
  const [draft, setDraft] = useState(recipe)
  const [ingredients, setIngredients] = useState(recipe.ingredients.join('\n'))
  const [steps, setSteps] = useState(recipe.steps.join('\n'))
  const [minutes, setMinutes] = useState(recipe.minutes?.toString() ?? '')
  const [makes, setMakes] = useState(recipe.makes?.toString() ?? '')
  const [link, setLink] = useState(recipe.link)
  const [problem, setProblem] = useState('')
  const set = (fields: Partial<Recipe>) => setDraft({ ...draft, ...fields })

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!draft.title.trim()) return setProblem('Give it a name first.')
    const url = webLink(link)
    if (link.trim() && !url) return setProblem('That link needs to start with https://')
    const restaurant = draft.restaurant.trim()
    const saved: Recipe = {
      ...draft,
      title: draft.title.trim(),
      minutes: Number(minutes) > 0 ? Math.round(Number(minutes)) : null,
      makes: Number(makes) > 0 ? Number(makes) : null,
      ingredients: entries(ingredients),
      steps: entries(steps),
      notes: draft.notes.trim(),
      link: url,
      restaurant,
      source: restaurant ? 'restaurant' : sourceOf(url),
    }
    change((book) => saveRecipe(book, saved))
    onClose(saved)
  }

  return (
    <Sheet title={title} onClose={() => onClose()}>
      <form onSubmit={save} noValidate>
        <label>Name<input value={draft.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <fieldset>
          <legend>List</legend>
          <div className="switch">
            {(['mine', 'wantToTry'] as const).map((shelf) => (
              <button key={shelf} type="button" aria-pressed={draft.shelf === shelf} onClick={() => set({ shelf })}>{words[shelf]}</button>
            ))}
          </div>
        </fieldset>
        <fieldset><legend>Vibe</legend><VibePicker value={draft.vibes} onChange={(vibes) => set({ vibes })} /></fieldset>
        <div className="two">
          <label>Minutes<input inputMode="numeric" value={minutes} placeholder="30"
            onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
          <label>Servings it makes<input inputMode="numeric" value={makes} placeholder="4"
            onChange={(e) => setMakes(e.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
        </div>
        <label>Ingredients, one per line<textarea rows={6} value={ingredients} onChange={(e) => setIngredients(e.target.value)} /></label>
        <label>Steps, one per line<textarea rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
        <label>Notes<textarea rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        <label>Restaurant<input value={draft.restaurant} onChange={(e) => set({ restaurant: e.target.value })} /></label>
        <label>Link<input type="url" inputMode="url" value={link} placeholder="https://" onChange={(e) => setLink(e.target.value)} /></label>
        <div className="sheet-end">
          {problem && <p role="alert" className="small">{problem}</p>}
          <button className="cut">Save</button>
        </div>
      </form>
    </Sheet>
  )
}

/** Paste or say a recipe, then check what came out before saving. A YouTube link looks itself up. */
export function TidyForm({ into, start = '', onClose }: { into?: Recipe; start?: string; onClose: (saved?: Recipe) => void }) {
  const [text, setText] = useState(start)
  const [result, setResult] = useState<Recipe>()
  const [video, setVideo] = useState<Video | null>(null)
  const [note, setNote] = useState('')
  const link = webLink(text.match(/https?:\/\/\S+/)?.[0] ?? '') || (into?.link ?? '')
  const videoId = videoIdIn(link)
  const isReel = sourceOf(link) === 'instagram'

  /** Fills in a recipe from the text. Something already saved keeps what the text doesn't mention. */
  function read(from: string, title = ''): Recipe {
    const found = tidy(from, title)
    if (!into) return found
    const isPlaceholder = into.source === 'instagram' || into.source === 'link'
    return {
      ...into,
      title: isPlaceholder && found.title ? found.title : into.title,
      minutes: found.minutes ?? into.minutes,
      makes: found.makes ?? into.makes,
      vibes: found.vibes.length ? found.vibes : into.vibes,
      ingredients: found.ingredients,
      steps: found.steps,
      notes: [into.notes, found.notes].filter(Boolean).join('\n'),
      link: into.link || found.link,
    }
  }

  useEffect(() => {
    setVideo(null)
    setNote('')
    if (!videoId) return
    let isCurrent = true
    setNote(words.looking)
    lookUpVideo(link).then((about) => {
      if (!isCurrent) return
      setVideo(about)
      if (!about) return setNote(words.noVideo)
      const found = read(`${link}\n${about.description ?? ''}`, about.title)
      // Nothing typed besides the link, so there's nothing to lose by moving on.
      const isOnlyLink = !text.replace(/https?:\/\/\S+/g, '').trim()
      if (isOnlyLink && found.ingredients.length) return setResult(found)
      setNote(about.description === null ? words.onlyTitle : found.ingredients.length ? '' : words.notWritten)
    })
    return () => { isCurrent = false }
  }, [videoId])

  async function paste() {
    try {
      const copied = (await navigator.clipboard.readText()).trim()
      if (!copied || copied === link) return setNote('Nothing copied yet. Copy the recipe first.')
      const all = copied.includes(link) ? copied : `${link}\n${copied}`
      const found = read(all, video?.title)
      if (found.ingredients.length) return setResult(found)
      setText(all)
      setNote("Couldn't spot any ingredients in that. Check that you copied all of it.")
    } catch {
      setNote(words.noPaste)
    }
  }

  if (result) return <RecipeForm recipe={result} title="Check it over" onClose={onClose} />
  return (
    <Sheet title={words.tidyTitle} onClose={() => onClose()}>
      <p>{words.tidyHint}</p>
      <label><span className="sr">Recipe</span>
        <textarea rows={isReel || videoId ? 6 : 11} value={text} placeholder={words.tidyExample} onChange={(e) => setText(e.target.value)} />
      </label>
      {(isReel || videoId) && (
        <div className="from-video">
          {video?.title && <p className="row-title">{video.title}</p>}
          <p role="status">{note || (isReel ? words.reelHint : '')}</p>
          <div className="actions">
            <a className="quiet" href={link} target="_blank" rel="noreferrer">{isReel ? words.openReel : words.openVideo}</a>
            <button className="quiet" onClick={paste}>{isReel ? words.pasteCaption : 'Paste what I copied'}</button>
          </div>
        </div>
      )}
      <div className="sheet-end"><button className="cut" disabled={!text.trim()} onClick={() => setResult(read(text, video?.title))}>{words.tidy}</button></div>
    </Sheet>
  )
}

function DishForm({ onClose }: { onClose: (saved?: Recipe) => void }) {
  const [dish, setDish] = useState(newRecipe({ shelf: 'wantToTry', source: 'restaurant' }))
  return (
    <Sheet title="From a restaurant" onClose={() => onClose()}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const saved = { ...dish, title: dish.title.trim(), restaurant: dish.restaurant.trim() }
        change((book) => saveRecipe(book, saved))
        onClose(saved)
      }}>
        <label>Dish<input value={dish.title} onChange={(e) => setDish({ ...dish, title: e.target.value })} /></label>
        <label>Restaurant<input value={dish.restaurant} onChange={(e) => setDish({ ...dish, restaurant: e.target.value })} /></label>
        <label>What did you notice? Flavors, textures, sauces
          <textarea rows={5} value={dish.notes} onChange={(e) => setDish({ ...dish, notes: e.target.value })} /></label>
        <div className="sheet-end"><button className="cut" disabled={!dish.title.trim()}>Save</button></div>
      </form>
    </Sheet>
  )
}

export function AddRecipe({ shared = '', onClose }: { shared?: string; onClose: () => void }) {
  const [way, setWay] = useState<'' | 'paste' | 'type' | 'restaurant'>(shared ? 'paste' : '')
  const done = (saved?: Recipe) => {
    onClose()
    if (saved) go(`/recipe/${saved.id}`)
  }
  if (way === 'paste') return <TidyForm start={shared} onClose={done} />
  if (way === 'type') return <RecipeForm recipe={newRecipe()} title={words.add} onClose={done} />
  if (way === 'restaurant') return <DishForm onClose={done} />
  return (
    <Sheet title={words.add} onClose={onClose}>
      <div className="ways">
        <button className="row" onClick={() => setWay('paste')}><span><span className="row-title">Paste it or say it</span><span className="small">Reels, Shorts, captions, messy notes</span></span></button>
        <button className="row" onClick={() => setWay('type')}><span><span className="row-title">Type it out</span><span className="small">Fill in each part yourself</span></span></button>
        <button className="row" onClick={() => setWay('restaurant')}><span><span className="row-title">From a restaurant</span><span className="small">A dish to learn at home</span></span></button>
      </div>
    </Sheet>
  )
}

