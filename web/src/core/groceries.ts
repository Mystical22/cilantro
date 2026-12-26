import { findRecipe, timesPlanned, type Book } from './book'
import type { Recipe } from './recipe'
import { sized } from './scale'
import { joinLists, shoppingList, type GroceryItem } from './shopping'

/** How many times to make a recipe for the days it's planned. Without its servings, every day is a new batch. */
export function batchesPlanned(book: Book, recipe: Recipe): number {
  const times = timesPlanned(book, recipe.id), { makes } = sized(recipe)
  return makes ? Math.ceil((times * book.eaters) / makes) : times
}

const toBuy = (book: Book, recipe: Recipe) => Array<Recipe>(Math.max(1, batchesPlanned(book, recipe))).fill(sized(recipe))

/** What's already in the basket stays there, unless more of it is needed now. */
const keepTicks = (list: GroceryItem[], before: GroceryItem[]) =>
  list.map((g) => ({ ...g, isInCart: before.some((old) => old.isInCart && old.name === g.name && old.amount === g.amount) }))

/** Starts the list over, for exactly these recipes. */
export function shopFor(book: Book, ids: string[]): Book {
  const recipes = ids.map((id) => findRecipe(book, id)).filter((r) => r !== undefined)
  const list = shoppingList(recipes.flatMap((r) => toBuy(book, r)), book.pantry)
  return { ...book, shopFor: recipes.map((r) => r.id), groceries: keepTicks(list, book.groceries) }
}

/** Adds one more recipe to the list and leaves the rest alone. */
export function addToGroceries(book: Book, id: string): Book {
  const recipe = findRecipe(book, id)
  if (!recipe || book.shopFor.includes(id)) return book
  const list = joinLists(book.groceries, shoppingList(toBuy(book, recipe), book.pantry))
  return { ...book, shopFor: [...book.shopFor, id], groceries: keepTicks(list, book.groceries) }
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
    const was = old ? batchesPlanned(before, old) : 0, now = batchesPlanned(after, recipe)
    if (!ids.includes(recipe.id)) {
      const isMorePlanned = timesPlanned(after, recipe.id) > timesPlanned(before, recipe.id)
      if (!isMorePlanned || now <= was || !shoppingList([recipe], after.pantry).length) continue
      ids.push(recipe.id)
    } else if (was > 0 && now === 0) ids.splice(ids.indexOf(recipe.id), 1)
    else if (was === now && old?.size === recipe.size && String(old?.ingredients) === String(recipe.ingredients)) continue
    hasChanged = true
  }
  return hasChanged ? shopFor(after, ids) : after
}
