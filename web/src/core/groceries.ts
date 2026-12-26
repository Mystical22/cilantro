import { findRecipe, timesPlanned, type Book } from './book'
import type { Recipe } from './recipe'
import { sized } from './scale'
import { pantryNames } from './pantry'
import { aisleOf, joinLists, parseAmount, shoppingList, neat, type GroceryItem } from './shopping'

/** The servings the plan needs. If a recipe doesn't say how many it makes, every planned meal is one. */
const servingsPlanned = (book: Book, recipe: Recipe) => timesPlanned(book, recipe.id) * (recipe.makes ? book.eaters : 1)

const batchesFor = (recipe: Recipe, servings: number) => Math.ceil(servings / (sized(recipe).makes ?? 1))

/** How many times to make a recipe for the days it's planned. Without its servings, every day is a new batch. */
export const batchesPlanned = (book: Book, recipe: Recipe) => batchesFor(recipe, servingsPlanned(book, recipe))

/** How many servings of a dish the list is for: what's planned, and what was added by hand. */
export function servingsListed(book: Book, recipe: Recipe): number {
  if (!book.shopFor.includes(recipe.id)) return 0
  const planned = servingsPlanned(book, recipe), extra = book.extraServings[recipe.id]
  // Added from its card, with nothing planned, it's one batch.
  if (!planned && extra === undefined) return Math.ceil(sized(recipe).makes ?? 1)
  return Math.max(1, planned + (extra ?? 0))
}

export const batchesListed = (book: Book, recipe: Recipe) => batchesFor(recipe, servingsListed(book, recipe))

const toBuy = (book: Book, recipe: Recipe) => Array<Recipe>(batchesListed(book, recipe)).fill(sized(recipe))

/** What's already in the basket stays there, unless more of it is needed now. */
const keepTicks = (list: GroceryItem[], before: GroceryItem[]) =>
  list.map((g) => ({ ...g, isInCart: before.some((old) => old.isInCart && !old.isOwn && old.name === g.name && old.amount === g.amount) }))

/** Starts the list over, for exactly these recipes. */
export function shopFor(old: Book, ids: string[]): Book {
  const recipes = ids.map((id) => findRecipe(old, id)).filter((r) => r !== undefined)
  const extraServings = Object.fromEntries(Object.entries(old.extraServings).filter(([id]) => ids.includes(id)))
  const book = { ...old, shopFor: recipes.map((r) => r.id), extraServings }
  const list = shoppingList(recipes.flatMap((r) => toBuy(book, r)), book.pantry)
  return { ...book, groceries: [...keepTicks(list, book.groceries), ...book.groceries.filter((g) => g.isOwn)] }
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

export const removeItem = (book: Book, item: GroceryItem): Book => ({ ...book, groceries: book.groceries.filter((g) => g !== item) })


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
 * Keeps the list in step after a change: a dish that needs another batch goes on it,
 * one that's taken off the plan comes off, and halving or doubling changes the amounts.
 */
export function keepUp(before: Book, after: Book): Book {
  // The change was to the list itself.
  if (after.groceries !== before.groceries) return after
  if (after.plan === before.plan && after.recipes === before.recipes && after.eaters === before.eaters) return after
  let hasChanged = before.shopFor.some((id) => !after.shopFor.includes(id))
  const ids = [...after.shopFor]
  for (const recipe of after.recipes) {
    const old = findRecipe(before, recipe.id)
    if (!ids.includes(recipe.id)) {
      const isMorePlanned = timesPlanned(after, recipe.id) > timesPlanned(before, recipe.id)
      if (!isMorePlanned || batchesPlanned(after, recipe) <= (old ? batchesPlanned(before, old) : 0) || !shoppingList([recipe], after.pantry).length) continue
      ids.push(recipe.id)
    } else if (old && servingsPlanned(before, old) > 0 && servingsPlanned(after, recipe) + (after.extraServings[recipe.id] ?? 0) <= 0) ids.splice(ids.indexOf(recipe.id), 1)
    else if (old && batchesListed(before, old) === batchesListed(after, recipe) && old?.size === recipe.size && String(old?.ingredients) === String(recipe.ingredients)) continue
    hasChanged = true
  }
  return hasChanged ? shopFor(after, ids) : after
}
