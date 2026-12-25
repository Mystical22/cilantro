import { entries, newRecipe, sourceOf, vibes, webLink, type Recipe, type Vibe } from './recipe'

/** Turns pasted or dictated text into a recipe. The user checks it before it's saved. */

const amount = String.raw`(?:\d+\s*[½¼¾⅓⅔]|[½¼¾⅓⅔]|\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)`
const unit = String.raw`(?:grams?|g|kg|ml|l|oz|lbs?|pounds?|cups?|tbsp|tablespoons?|tsp|teaspoons?|cloves?|cans?|packs?|bunch|slices?|pinch)`
const startsWithAmount = new RegExp(`^[~]?${amount}(?:\\s*-\\s*${amount})?\\s*${unit}?\\b`, 'i')
const notFood = /^\s*(?:°|degrees?|c\b|f\b|min|minutes?|mins|hours?|hrs?|seconds?|secs?|times?|servings?|people|more|x\b)/i
const bullet = /^\s*(?:[•*\-–▢☐✓]|\d+[.)])\s+/
const numbered = /^\s*(?:step\s*)?\d+[.):]\s+/i
const verbs = /^(?:add|bake|beat|blend|boil|broil|brush|chill|chop|combine|cook|cover|cut|drain|fold|freeze|fry|garnish|grill|heat|knead|let|marinate|mash|melt|microwave|mix|peel|place|pour|preheat|put|refrigerate|rinse|roast|roll|saute|sauté|season|serve|simmer|slice|soak|spread|sprinkle|steam|stir|take|then|toast|top|toss|transfer|whisk)\b/i

const ingredientHeading = /^\W*ingredients?\b[^a-z]*$/i
const stepHeading = /^\W*(?:steps?|instructions?|directions?|method|how to make(?: it)?)\b[^a-z]*$/i
const noteHeading = /^\W*(?:notes?|tips?)\b[^a-z]*$/i

export function minutesIn(text: string): number | null {
  const said = text.match(/(?:total|ready in|takes?|time:?)\D{0,15}(?:(\d+)\s*(?:hours?|hrs?|h)\b)?\D{0,5}(?:(\d+)\s*(?:minutes?|mins?|m)\b)?/i)
  const minutes = Number(said?.[1] ?? 0) * 60 + Number(said?.[2] ?? 0)
  return minutes > 0 && minutes <= 1440 ? minutes : null
}

export const vibesIn = (text: string): Vibe[] => vibes.filter((v) => new RegExp(`\\b${v}s?\\b`, 'i').test(text))

/** Pulls "200g spaghetti" and "3 tbsp butter" out of spoken sentences. */
function spokenIngredients(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(new RegExp(`(?<![\\w/.])(${amount})\\s*(${unit}\\b)?\\s*(?:of\\s+)?`, 'gi'))) {
    const rest = text.slice(match.index + match[0].length)
    if (notFood.test(rest)) continue
    const name = rest.split(/[,.;:\n(]|\s(?:and|with|in|into|on|until|for|then|to|over|at|plus)\s/i)[0].trim()
    if (name && name.split(' ').length <= 4) found.push(`${match[1]} ${match[2] ?? ''} ${name}`.replace(/\s+/g, ' '))
  }
  return [...new Set(found)]
}

export function tidy(pasted: string): Recipe {
  const link = webLink(pasted.match(/https?:\/\/\S+/)?.[0] ?? '')
  const recipe = newRecipe({ link, source: sourceOf(link), minutes: minutesIn(pasted), vibes: vibesIn(pasted) })
  const lines = entries(pasted.replace(/https?:\/\/\S+/g, ' ').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' '))

  let section: 'start' | 'ingredients' | 'steps' | 'notes' = 'start'
  const notes: string[] = []
  for (const line of lines) {
    if (ingredientHeading.test(line)) { section = 'ingredients'; continue }
    if (stepHeading.test(line)) { section = 'steps'; continue }
    if (noteHeading.test(line)) { section = 'notes'; continue }
    const clean = line.replace(bullet, '').replace(numbered, '').trim()
    if (!/[\p{L}\p{N}]/u.test(clean)) continue
    const isShortTitle = clean.length <= 60 && !/[.!?]$/.test(clean) && !startsWithAmount.test(clean)
    if (!recipe.title && section === 'start' && isShortTitle && !(lines.length === 1 && /,/.test(clean))) {
      recipe.title = clean
    } else if (section === 'ingredients') recipe.ingredients.push(clean)
    else if (section === 'steps') recipe.steps.push(clean)
    else if (section === 'notes') notes.push(clean)
    else if (numbered.test(line) || verbs.test(clean)) recipe.steps.push(clean)
    else if (startsWithAmount.test(clean) && !notFood.test(clean.replace(startsWithAmount, ''))) recipe.ingredients.push(clean)
    else if (bullet.test(line)) recipe.ingredients.push(clean)
    else notes.push(clean)
  }

  // One long paragraph, as when it's dictated.
  if (!recipe.ingredients.length && recipe.steps.length + notes.length > 0) {
    const talk = [...recipe.steps, ...notes].join('. ')
    const said = spokenIngredients(talk)
    if (said.length) {
      recipe.ingredients = said
      recipe.steps = talk.split(/(?<=[.!?])\s+|,?\s+(?:and )?then\s+/i).map((s) => s.trim().replace(/[.]+$/, '')).filter(Boolean)
        .map((s) => s[0].toUpperCase() + s.slice(1))
      notes.length = 0
    }
  }
  recipe.notes = notes.join('\n')
  if (!recipe.title && recipe.source === 'instagram') recipe.title = 'Instagram reel'
  if (recipe.source !== 'own') recipe.shelf = 'wantToTry'
  return recipe
}
