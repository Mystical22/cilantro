import { findRecipe, readBook, stillPlanned, type Book, type PlannedMeal } from './book'
import { today } from './days'
import type { Recipe } from './recipe'
import { sized } from './scale'
import { pantryNames } from './pantry'
import { aisleOf, joinLists, parseAmount, shoppingList, neat, type GroceryItem } from './shopping'

/** Servings for one person: a planned meal that's on the list is one. */
const servingsPlanned = (book: Book, recipe: Recipe) => stillPlanned(book, recipe.id).filter((p) => p.isListed).length

/** How many times to make a recipe. Without its servings, every one is a new batch. */
const batchesFor = (recipe: Recipe, servings: number) => Math.ceil(servings / (sized(recipe).makes ?? 1))

/** How many servings of a dish the list is for, per person: what's planned, and what was added by hand. */
export function servingsListed(book: Book, recipe: Recipe): number {
  if (!book.shopFor.includes(recipe.id)) return 0
  const planned = servingsPlanned(book, recipe), extra = book.extraServings[recipe.id]
  // Added from its card, with nothing planned, it's one batch.
  if (!planned && extra === undefined) return Math.ceil(sized(recipe).makes ?? 1)
  return Math.max(1, planned + (extra ?? 0))
}

export const batchesListed = (book: Book, recipe: Recipe) => batchesFor(recipe, servingsListed(book, recipe) * book.eaters)

/** What cooking for more people does to the ingredients of these dishes. A big batch may already be enough for everyone. */
export function moreEaters(book: Book, recipes: Recipe[]): string {
  if (book.eaters < 2) return ''
  const fewer = recipes.flatMap((recipe) => {
    const servings = servingsListed(book, recipe) || stillPlanned(book, recipe.id).length
    const batches = batchesFor(recipe, servings * book.eaters)
    return batches < batchesFor(recipe, servings) * book.eaters ? [`${recipe.title} only needs ${batches === 1 ? 'one batch' : `${batches} batches`}.`] : []
  })
  const times = ({ 2: 'doubled', 3: 'tripled' } as Record<number, string>)[book.eaters] ?? `times ${book.eaters}`
  return [...(fewer.length && fewer.length === recipes.length ? [] : [`Ingredients ${times}.`]), ...fewer].join(' ')
}

const toBuy = (book: Book, recipe: Recipe) => Array<Recipe>(batchesListed(book, recipe)).fill(sized(recipe))

/** What's already in the basket stays there, unless more of it is needed now. */
const keepTicks = (list: GroceryItem[], before: GroceryItem[]) =>
  list.map((g) => ({ ...g, isInCart: before.some((old) => old.isInCart && !old.isOwn && old.name === g.name && old.amount === g.amount) }))

const keyOf = (item: GroceryItem) => `${item.name}|${item.amount}`

/** Starts the list over, for exactly these recipes. */
export function shopFor(old: Book, ids: string[]): Book {
  const recipes = ids.map((id) => findRecipe(old, id)).filter((r) => r !== undefined)
  const extraServings = Object.fromEntries(Object.entries(old.extraServings).filter(([id]) => ids.includes(id)))
  const plan = old.plan.map((p) => (p.isListed && !ids.includes(p.recipeId) ? { ...p, isListed: false } : p))
  const book = { ...old, plan, shopFor: recipes.map((r) => r.id), extraServings }
  const needed = shoppingList(recipes.flatMap((r) => toBuy(book, r)), book.pantry)
  // Something deleted stays off, unless a different amount is needed now.
  const leftOut = book.leftOut.filter((key) => needed.some((g) => keyOf(g) === key))
  const list = needed.filter((g) => !leftOut.includes(keyOf(g)))
  return { ...book, leftOut, groceries: [...keepTicks(list, book.groceries), ...book.groceries.filter((g) => g.isOwn)] }
}

/** Puts a dish on the list or takes it off again. */
export const toggleDish = (book: Book, id: string): Book =>
  shopFor(book, book.shopFor.includes(id) ? book.shopFor.filter((x) => x !== id) : [...book.shopFor, id])

/** Sets how many servings of a dish to shop for. None takes it off the list. */
export function setServings(book: Book, id: string, servings: number): Book {
  const recipe = findRecipe(book, id)
  if (!recipe) return book
  if (servings <= 0) return shopFor(book, book.shopFor.filter((x) => x !== id))
  const extraServings = { ...book.extraServings, [id]: servings - servingsPlanned(book, recipe) }
  if (!extraServings[id]) delete extraServings[id]
  return shopFor({ ...book, extraServings }, book.shopFor.includes(id) ? book.shopFor : [...book.shopFor, id])
}

/** Planned meals that could still go on the list. */
export const notListed = (book: Book, meals: PlannedMeal[]) =>
  meals.filter((p) => !p.isListed && p.day >= today() && findRecipe(book, p.recipeId)?.ingredients.length)

/** Puts planned meals on the list, one serving each for everyone who's eating. */
export function listPlanned(book: Book, meals: PlannedMeal[]): Book {
  const added = notListed(book, meals)
  const plan = book.plan.map((p) => (added.some((a) => a.id === p.id) ? { ...p, isListed: true } : p))
  // What was added by hand before covers these meals, so the same dinner isn't bought twice.
  const extraServings = { ...book.extraServings }
  for (const id of new Set(added.map((p) => p.recipeId))) {
    const recipe = findRecipe(book, id)!
    if (!(extraServings[id] > 0) || servingsPlanned(book, recipe)) continue
    extraServings[id] = Math.max(0, extraServings[id] - added.filter((p) => p.recipeId === id).length)
    if (!extraServings[id]) delete extraServings[id]
  }
  return shopFor({ ...book, plan, extraServings }, [...new Set([...book.shopFor, ...added.map((p) => p.recipeId)])])
}

/** Takes everything off, also what was typed in. */
export const clearGroceries = (book: Book): Book => ({ ...shopFor(book, []), groceries: [], leftOut: [] })

/** Puts back a list that was cleared, as it was in `old`. */
export const restoreGroceries = (book: Book, old: Book): Book => readBook({
  ...book, groceries: old.groceries, shopFor: old.shopFor, extraServings: old.extraServings, leftOut: old.leftOut,
  plan: book.plan.map((p) => (old.plan.some((o) => o.id === p.id && o.isListed) ? { ...p, isListed: true } : p)),
})

/** Reads what someone typed or said: "2 lemons, paper towels and oat milk" is three things. */
export function ownItems(text: string): GroceryItem[] {
  // Someone talking doesn't say commas, so foods in a row are told apart. Anything with an amount or a comma isn't.
  const parts = text.split(/[,;\n]|\band\b|&/i).map((p) => p.trim()).filter(Boolean)
  const things = parts.length === 1 && !/\d/.test(parts[0]) ? spoken(parts[0]) : parts
  return things.map((thing) => {
    const { number, unit, name } = parseAmount(thing)
    const called = name || thing
    return { name: called, amount: number === null ? '' : `${neat(number, unit)} ${unit}`.trim(), aisle: aisleOf(called), isInCart: false, isOwn: true as const }
  })
}

function spoken(text: string): string[] {
  const names = pantryNames(text)
  // Only when every one is a food. "birthday candles" and "dish soap" are one thing each.
  return names.length > 1 && names.every((n) => aisleOf(n) !== 'Other') ? names : [text]
}

/** Adds things that aren't from a recipe. One that's already there isn't added twice. */
export function addOwn(book: Book, text: string): Book {
  const added = ownItems(text).filter((g, i, all) =>
    !book.groceries.some((old) => old.isOwn && old.name === g.name && old.amount === g.amount) && all.findIndex((x) => x.name === g.name && x.amount === g.amount) === i)
  return { ...book, groceries: [...book.groceries, ...added] }
}

const isSame = (a: GroceryItem, b: GroceryItem) => keyOf(a) === keyOf(b) && a.isOwn === b.isOwn

/** Takes one thing off the list. The dish it was for stays. */
export const removeItem = (book: Book, item: GroceryItem): Book => ({
  ...book, groceries: book.groceries.filter((g) => !isSame(g, item)),
  leftOut: item.isOwn ? book.leftOut : [...new Set([...book.leftOut, keyOf(item)])],
})

/** Puts it back where it was. */
export function putBack(book: Book, item: GroceryItem, index: number): Book {
  if (book.groceries.some((g) => isSame(g, item))) return book
  return { ...book, groceries: book.groceries.toSpliced(index, 0, item), leftOut: book.leftOut.filter((key) => item.isOwn || key !== keyOf(item)) }
}

/** Adds one more recipe to the list and leaves the rest alone. */
export function addToGroceries(book: Book, id: string): Book {
  const recipe = findRecipe(book, id)
  if (!recipe || book.shopFor.includes(id)) return book
  const own = book.groceries.filter((g) => g.isOwn), others = book.groceries.filter((g) => !g.isOwn)
  const listed = { ...book, shopFor: [...book.shopFor, id] }
  const list = joinLists(others, shoppingList(toBuy(listed, recipe), book.pantry))
  return { ...listed, groceries: [...keepTicks(list, others), ...own] }
}

/**
 * Keeps the list in step after a change: a dish that's taken off the plan comes off,
 * and halving, doubling or cooking for more people changes the amounts.
 */
export function keepUp(before: Book, after: Book): Book {
  // The change was to the list itself.
  if (after.groceries !== before.groceries) return after
  if (after.plan === before.plan && after.recipes === before.recipes && after.eaters === before.eaters) return after
  let hasChanged = before.shopFor.some((id) => !after.shopFor.includes(id))
  const ids = after.shopFor.filter((id) => {
    const old = findRecipe(before, id), recipe = findRecipe(after, id)
    if (!old || !recipe) { hasChanged = true; return recipe !== undefined }
    const isOff = servingsPlanned(before, old) > 0 && servingsPlanned(after, recipe) + (after.extraServings[id] ?? 0) <= 0
    if (isOff || batchesListed(before, old) !== batchesListed(after, recipe) || old.size !== recipe.size || String(old.ingredients) !== String(recipe.ingredients)) hasChanged = true
    return !isOff
  })
  return hasChanged ? shopFor(after, ids) : after
}
