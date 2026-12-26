import { today } from './days'
import { newId, newRecipe, vibes, webLink, type Recipe, type Shelf } from './recipe'
import { sizes } from './scale'
import type { GroceryItem } from './shopping'

export interface Meal {
  id: string
  day: string
  title: string
  recipeId: string | null
  /** Key of the photo in the photo store. */
  photo: string | null
}

/** The meals of a day that can be planned. */
export const slots = ['breakfast', 'lunch', 'dinner'] as const
export type Slot = (typeof slots)[number]

export interface PlannedMeal {
  id: string
  day: string
  slot: Slot
  recipeId: string
  /** Whether the grocery list counts this meal. */
  isListed: boolean
}

export type NewPlannedMeal = Omit<PlannedMeal, 'id' | 'isListed'>

/** Everything the user has saved. The functions below return a changed copy. */
export interface Book {
  recipes: Recipe[]
  /** Best first. Only holds recipes that have been cooked and compared. */
  ranking: string[]
  meals: Meal[]
  plan: PlannedMeal[]
  groceries: GroceryItem[]
  /** The recipes the grocery list was made for. */
  shopFor: string[]
  /** Servings added to the list by hand, on top of what's planned. Below zero if some were taken off. */
  extraServings: Record<string, number>
  /** What was deleted from the list, by name and amount, so it stays off when the list is made again. */
  leftOut: string[]
  /** What's at home, in the user's own words. */
  pantry: string
  /** How many people a planned meal feeds. */
  eaters: number
}

export const emptyBook = (): Book => ({
  recipes: [], ranking: [], meals: [], plan: [], groceries: [], shopFor: [], extraServings: {}, leftOut: [], pantry: '', eaters: 1,
})

export const findRecipe = (book: Book, id: string | null) => book.recipes.find((r) => r.id === id)

/** 1 is the best. */
export const rankOf = (book: Book, id: string) => book.ranking.indexOf(id) + 1 || null

/** Ranked recipes come first in order, then the rest by name. */
export function recipesOn(book: Book, shelf: Shelf): Recipe[] {
  const place = (r: Recipe) => rankOf(book, r.id) ?? Infinity
  return book.recipes
    .filter((r) => r.shelf === shelf)
    .sort((a, b) => (place(a) === place(b) ? a.title.localeCompare(b.title, undefined, { numeric: true }) : place(a) - place(b)))
}

export const saveRecipe = (book: Book, recipe: Recipe): Book => ({
  ...book,
  recipes: findRecipe(book, recipe.id)
    ? book.recipes.map((r) => (r.id === recipe.id ? recipe : r))
    : [...book.recipes, recipe],
  ranking: recipe.shelf === 'wantToTry' ? book.ranking.filter((id) => id !== recipe.id) : book.ranking,
})

export const deleteRecipe = (book: Book, id: string): Book => ({
  ...book,
  recipes: book.recipes.filter((r) => r.id !== id),
  ranking: book.ranking.filter((r) => r !== id),
  plan: book.plan.filter((p) => p.recipeId !== id),
  shopFor: book.shopFor.filter((r) => r !== id),
  meals: book.meals.map((m) => (m.recipeId === id ? { ...m, recipeId: null } : m)),
})

/** Cooking something from "want to try" moves it to "my recipes". */
export const markCooked = (book: Book, id: string, day = today()): Book => ({
  ...book,
  recipes: book.recipes.map((r) => (r.id === id ? { ...r, shelf: 'mine', cookedOn: [...r.cookedOn, day] } : r)),
})

/** Takes back the last time it was marked as cooked, and a place in the ranking it got from that. */
export function undoCooked(book: Book, id: string, before: { shelf: Shelf; wasRanked: boolean }): Book {
  return {
    ...book,
    recipes: book.recipes.map((r) => (r.id === id ? { ...r, shelf: before.shelf, cookedOn: r.cookedOn.slice(0, -1) } : r)),
    ranking: before.wasRanked ? book.ranking : book.ranking.filter((r) => r !== id),
  }
}

export function place(book: Book, id: string, position: number): Book {
  if (!findRecipe(book, id)) return book
  return { ...book, ranking: book.ranking.filter((r) => r !== id).toSpliced(position, 0, id) }
}

export const isPhotoUsed = (book: Book, photo: string) => book.meals.some((m) => m.photo === photo)

/** Every photo once, newest first, with those of the given recipe ahead of the rest. */
export function earlierPhotos(book: Book, recipeId: string | null): string[] {
  const newest = [...book.meals].sort((a, b) => b.day.localeCompare(a.day))
  const first = newest.filter((m) => recipeId && m.recipeId === recipeId)
  return [...new Set([...first, ...newest].map((m) => m.photo).filter((p) => p !== null))]
}

export const latestPhoto = (book: Book, recipeId: string) =>
  book.meals.filter((m) => m.recipeId === recipeId && m.photo).sort((a, b) => b.day.localeCompare(a.day))[0]?.photo ?? null

export const mealsOn = (book: Book, day: string) => book.meals.filter((m) => m.day === day)
export const planOn = (book: Book, day: string) =>
  book.plan.filter((p) => p.day === day).sort((a, b) => slots.indexOf(a.slot) - slots.indexOf(b.slot))
export const planFor = (book: Book, day: string, slot: Slot) => book.plan.filter((p) => p.day === day && p.slot === slot)

/** The meals a recipe is still to be cooked for, from today on. */
export const stillPlanned = (book: Book, id: string, from = today()) => book.plan.filter((p) => p.recipeId === id && p.day >= from)
export const timesPlanned = (book: Book, id: string, from = today()) => stillPlanned(book, id, from).length

/** The same dish only goes on a meal once. It's not on the grocery list until someone puts it there. */
export const addToPlan = (book: Book, meals: NewPlannedMeal[]): Book => ({
  ...book,
  plan: [...book.plan, ...meals
    .filter((m) => !planFor(book, m.day, m.slot).some((p) => p.recipeId === m.recipeId))
    .map(({ day, slot, recipeId }) => ({ id: newId(), day, slot, recipeId, isListed: false }))],
})

/** The soonest time a recipe is still planned. */
export const nextPlanned = (book: Book, recipeId: string, from = today()): PlannedMeal | undefined =>
  book.plan.filter((p) => p.recipeId === recipeId && p.day >= from).sort((a, b) => a.day.localeCompare(b.day))[0]

export function movePlanned(book: Book, id: string, day: string, slot: Slot): Book {
  const meal = book.plan.find((p) => p.id === id)
  if (!meal || (meal.day === day && meal.slot === slot)) return book
  const rest = removeFromPlan(book, [id])
  return planFor(rest, day, slot).some((p) => p.recipeId === meal.recipeId) ? rest : { ...rest, plan: [...rest.plan, { ...meal, day, slot }] }
}

export const removeFromPlan = (book: Book, ids: string[]): Book => ({ ...book, plan: book.plan.filter((p) => !ids.includes(p.id)) })

/** A meal made from a saved recipe also counts as cooking it, and ticks it off that day's plan. */
export function logMeal(book: Book, meal: Meal): Book {
  const logged = { ...book, meals: [...book.meals, meal] }
  if (!meal.recipeId) return logged
  const done = book.plan.findIndex((p) => p.recipeId === meal.recipeId && p.day === meal.day)
  return { ...markCooked(logged, meal.recipeId, meal.day), plan: done < 0 ? book.plan : book.plan.toSpliced(done, 1) }
}

export function deleteMeal(book: Book, id: string): Book {
  const meal = book.meals.find((m) => m.id === id)
  if (!meal) return book
  return {
    ...book,
    meals: book.meals.filter((m) => m.id !== id),
    recipes: book.recipes.map((r) => {
      const day = r.id === meal.recipeId ? r.cookedOn.indexOf(meal.day) : -1
      return day < 0 ? r : { ...r, cookedOn: r.cookedOn.toSpliced(day, 1) }
    }),
  }
}

const list = (value: unknown): any[] => (Array.isArray(value) ? value : [])
const strings = (value: unknown): string[] => list(value).filter((v) => typeof v === 'string')
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/** Reads a saved book or a backup. Anything missing or odd falls back to its default. */
export function readBook(data: any): Book {
  if (!data || !Array.isArray(data.recipes)) throw new Error("That file doesn't hold a Cilantro recipe book.")
  const recipes = list(data.recipes).filter((r) => r && text(r.title)).map((r) => {
    const link = webLink(text(r.link))
    return newRecipe({
      id: text(r.id) || newId(),
      title: r.title,
      shelf: r.shelf === 'wantToTry' ? 'wantToTry' : 'mine',
      minutes: Number.isFinite(r.minutes) && r.minutes > 0 ? r.minutes : null,
      makes: Number.isFinite(r.makes) && r.makes > 0 ? r.makes : null,
      size: sizes.find((s) => s === r.size) ?? 1,
      vibes: vibes.filter((v) => list(r.vibes).includes(v)),
      ingredients: strings(r.ingredients),
      steps: strings(r.steps),
      notes: text(r.notes),
      source: ['instagram', 'restaurant', 'link'].includes(r.source) ? r.source : 'own',
      restaurant: text(r.restaurant),
      link,
      cookedOn: strings(r.cookedOn),
      look: Number.isInteger(r.look) && r.look > 0 ? r.look : 0,
    })
  })
  const known = new Set(recipes.map((r) => r.id))
  const listed = strings(data.shopFor).filter((id) => known.has(id))
  return {
    recipes,
    ranking: [...new Set(strings(data.ranking))].filter((id) => known.has(id)),
    meals: list(data.meals).filter((m) => m && text(m.day) && text(m.title)).map((m) => ({
      id: text(m.id) || newId(), day: m.day, title: m.title,
      recipeId: known.has(m.recipeId) ? m.recipeId : null, photo: text(m.photo) || null,
    })),
    plan: list(data.plan).filter((p) => p && text(p.day) && known.has(p.recipeId)).map((p) => ({
      id: text(p.id) || newId(), day: p.day, recipeId: p.recipeId,
      // Plans from before there were meals go where the recipe fits.
      slot: slots.find((s) => s === p.slot) ?? slots.findLast((s) => recipes.find((r) => r.id === p.recipeId)?.vibes.includes(s)) ?? 'dinner',
      // In older books, everything planned was on the list by itself.
      isListed: listed.includes(p.recipeId) && p.isListed !== false,
    })),
    groceries: list(data.groceries).filter((g) => g && text(g.name)).map((g) => ({
      name: g.name, amount: text(g.amount), aisle: text(g.aisle) || 'Other', isInCart: g.isInCart === true, ...(g.isOwn === true && { isOwn: true as const }),
    })),
    shopFor: listed,
    extraServings: Object.fromEntries(listed.filter((id) => Number.isInteger(data.extraServings?.[id]) && data.extraServings[id] !== 0).map((id) => [id, data.extraServings[id]])),
    leftOut: strings(data.leftOut),
    pantry: text(data.pantry),
    eaters: Number.isInteger(data.eaters) && data.eaters > 0 ? data.eaters : 1,
  }
}
