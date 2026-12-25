import { findRecipe, timesPlanned, type Book } from './book'
import type { Recipe } from './recipe'
import { joinLists, shoppingList, type GroceryItem } from './shopping'

/** A dish planned twice needs twice the shopping. */
const batches = (book: Book, recipe: Recipe) => Array<Recipe>(Math.max(1, timesPlanned(book, recipe.id))).fill(recipe)

/** What's already in the basket stays there, unless more of it is needed now. */
const keepTicks = (list: GroceryItem[], before: GroceryItem[]) =>
  list.map((g) => ({ ...g, isInCart: before.some((old) => old.isInCart && old.name === g.name && old.amount === g.amount) }))

/** Starts the list over, for exactly these recipes. */
export function shopFor(book: Book, ids: string[]): Book {
  const recipes = ids.map((id) => findRecipe(book, id)).filter((r) => r !== undefined)
  const list = shoppingList(recipes.flatMap((r) => batches(book, r)), book.pantry)
  return { ...book, shopFor: recipes.map((r) => r.id), groceries: keepTicks(list, book.groceries) }
}

/** Adds one more recipe to the list and leaves the rest alone. */
export function addToGroceries(book: Book, id: string): Book {
  const recipe = findRecipe(book, id)
  if (!recipe || book.shopFor.includes(id)) return book
  const list = joinLists(book.groceries, shoppingList(batches(book, recipe), book.pantry))
  return { ...book, shopFor: [...book.shopFor, id], groceries: keepTicks(list, book.groceries) }
}
