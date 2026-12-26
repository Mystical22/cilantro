import { isTranscript, readTranscript } from './transcript'
import { entries, newRecipe, sourceOf, vibes, webLink, type Recipe, type Vibe } from './recipe'

/** Turns pasted or dictated text into a recipe. The user checks it before it's saved. */

const amount = String.raw`(?:\d+\s*[½¼¾⅓⅔]|[½¼¾⅓⅔]|\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)`
const unit = String.raw`(?:grams?|g|kg|ml|l|oz|lbs?|pounds?|cups?|tbsp|tablespoons?|tsp|teaspoons?|cloves?|cans?|packs?|bunch|slices?|pinch)`
const startsWithAmount = new RegExp(`^[~]?${amount}(?:\\s*-\\s*${amount})?\\s*${unit}?\\b`, 'i')
const notFood = /^\s*(?:°|degrees?|c\b|f\b|min|minutes?|mins|hours?|hrs?|seconds?|secs?|times?|servings?|people|more|x\b)/i
const bullet = /^\s*(?:[•*\-–▢☐✓]|\d+[.)])\s+/
const numbered = /^\s*(?:step\s*)?\d+[.):]\s+/i
const verbs = /^(?:add|bake|beat|blend|boil|broil|brush|chill|chop|combine|cook|cover|cut|drain|fold|freeze|fry|garnish|grill|heat|knead|let|marinate|mash|melt|microwave|mix|peel|place|pour|preheat|put|refrigerate|rinse|roast|roll|saute|sauté|season|serve|simmer|slice|soak|spread|sprinkle|steam|stir|take|then|toast|top|toss|transfer|whisk|scramble|drizzle|mince|grate|flip|remove|press|stuff|wrap|poach|sear|dice)\b/i

// Headings can carry a little extra, like "Ingredients (serves 2):".
const extra = String.raw`(?:\s*\([^)]*\)|\s+for\b[^:]*)?`
const foodWords = String.raw`(?:ingredients?|what you(?:['’]ll)? need|you(?:['’]ll| will) need)`
const stepWords = String.raw`(?:steps?|instructions?|directions?|method|how to make(?: it)?)`
const ingredientHeading = new RegExp(`^\\W*${foodWords}\\b${extra}[^a-z]*$`, 'i')
const stepHeading = new RegExp(`^\\W*${stepWords}\\b${extra}[^a-z]*$`, 'i')
// Or everything is on the same line: "Ingredients: 2 eggs, rice, soy sauce".
const ingredientLine = new RegExp(`^\\W*${foodWords}\\b${extra}\\s*:\\s*(.+)$`, 'i')
const stepLine = new RegExp(`^\\W*${stepWords}\\b${extra}\\s*:\\s*(.+)$`, 'i')
/** Lines around a video that aren't part of the recipe. */
const chatter = [
  /^\W*(?:\d{1,2}:)?\d{1,2}:\d{2}\b/, // 0:45 Making the sauce
  /\b(?:subscribe|link in (?:my )?bio|turn on notifications|business (?:inquiries|enquiries|email)|affiliate|use (?:my )?code|follow (?:me|us|for|along|@)|save this (?:for|recipe|post|reel|video)|tag (?:a|someone|your) )/i,
  /^\W*(?:comment|dm me|dm)\b.*\b(?:recipe|link|send)\b/i,
  /^\W*(?:view all .*comments?|[\d,.]+[km]? (?:likes?|views?|comments?)|follow|reply|original audio|edited|\d+\s?[wdh])\W*$/i,
  /^\W*@[\w.]+\W*$/,
]
const noteHeading = /^\W*(?:notes?|tips?)\b[^a-z]*$/i

export function minutesIn(text: string): number | null {
  const said = text.match(/(?:total|ready in|takes?|time:?)\D{0,15}(?:(\d+)\s*(?:hours?|hrs?|h)\b)?\D{0,5}(?:(\d+)\s*(?:minutes?|mins?|m)\b)?/i)
  const minutes = Number(said?.[1] ?? 0) * 60 + Number(said?.[2] ?? 0)
  return minutes > 0 && minutes <= 1440 ? minutes : null
}

const serves = /\b(?:serves|servings?|yields?|makes|portions?)\s*:?\s*(?:about\s+)?(\d+)(?!\d|\s*(?:cookies|truffles|balls|bites|dumplings|cups?|ml|g|oz|min))|\b(\d+)\s+(?:servings|portions)\b/i
const onlyServes = /^\W*(?:(?:serves|servings?|yields?|makes|portions?)\s*:?\s*(?:about\s+)?\d+(?:\s*(?:-|–|to)\s*\d+)?(?:\s+(?:people|servings|portions))?|\d+\s+(?:servings|portions))\W*$/i

/** Small things like cookies are left out, because one of them isn't a serving. */
export function servingsIn(text: string): number | null {
  const said = text.match(serves), n = Number(said?.[1] ?? said?.[2])
  return n > 0 && n <= 100 ? n : null
}

export const vibesNamed = (text: string): Vibe[] => vibes.filter((v) => new RegExp(`\\b${v}s?\\b`, 'i').test(text))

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

/** A title found elsewhere, like the name of the video, wins over a guess from the text. */
export function tidy(pasted: string, title = ''): Recipe {
  const link = webLink(pasted.match(/https?:\/\/\S+/)?.[0] ?? '')
  const recipe = newRecipe({ title, link, source: sourceOf(link), minutes: minutesIn(pasted), makes: servingsIn(pasted), vibes: vibesNamed(pasted) })
  if (isTranscript(pasted)) return { ...recipe, ...readTranscript(pasted), shelf: 'wantToTry' }
  const lines = entries(pasted.replace(/https?:\/\/\S+/g, ' ').replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' ')
    .replace(/(\d)\uFE0F?\u20E3/g, '$1. '))

  let section: 'start' | 'ingredients' | 'steps' | 'notes' = 'start'
  const notes: string[] = []
  for (const line of lines) {
    if (onlyServes.test(line) || chatter.some((c) => c.test(line))) continue
    if (ingredientHeading.test(line)) { section = 'ingredients'; continue }
    if (stepHeading.test(line)) { section = 'steps'; continue }
    if (noteHeading.test(line)) { section = 'notes'; continue }
    const foods = line.match(ingredientLine)?.[1], method = line.match(stepLine)?.[1]
    if (foods) { section = 'ingredients'; recipe.ingredients.push(...foods.split(/[;•]|,(?![^(]*\))/).map((f) => f.trim().replace(/\.$/, '')).filter(Boolean)); continue }
    if (method) { section = 'steps'; recipe.steps.push(...method.split(/(?<=[.!])\s+(?=\p{Lu})/u)); continue }
    // Many captions use emoji as bullets.
    const clean = line.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').replace(bullet, '').replace(numbered, '').trim()
    if (!/[\p{L}\p{N}]/u.test(clean)) continue
    // "For the sauce:" isn't something to buy.
    if (section !== 'notes' && clean.length <= 40 && clean.endsWith(':')) continue
    // The steps can start without a heading.
    if (section === 'ingredients' && clean.length > 25 && verbs.test(clean)) section = 'steps'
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
  // "These puff pastry trees are one of my favorites" says what it is.
  const named = notes[0]?.match(/^(?:these|this|my|our)\s+((?:[\p{L}'’&-]+\s+){1,6}?)(?:is|are|was|were|has|have)\b/iu)?.[1].trim()
  if (!recipe.title && named && !/^(?:recipe|one|dish|video|week|year)s?$/i.test(named)) recipe.title = named[0].toUpperCase() + named.slice(1)
  recipe.notes = notes.join('\n')
  if (!recipe.title && recipe.source === 'instagram') recipe.title = 'Instagram reel'
  if (recipe.source !== 'own') recipe.shelf = 'wantToTry'
  return recipe
}
