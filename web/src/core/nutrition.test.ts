import { expect, test } from 'vitest'
import * as b from './book'
import { inDish, inIngredient, summarize } from './nutrition'
import { pantryNames } from './pantry'
import { newRecipe } from './recipe'
import { weekName, weekOf } from './days'

const calories = (text: string) => Math.round(inIngredient(text)?.has.calories ?? -1)

test('ingredients are roughly right', () => {
  const near = (text: string, low: number, high: number) => { expect(calories(text), text).toBeGreaterThanOrEqual(low); expect(calories(text), text).toBeLessThanOrEqual(high) }
  near('2 eggs', 130, 160); near('1 tbsp olive oil', 115, 125); near('1/2 cup oats (45 g)', 165, 175); near('200g noodles', 700, 760)
  near('2 tbsp smooth peanut butter', 180, 200); near('1 cup milk', 120, 150); near('1 stick butter', 780, 830); near('oats 45 g', 165, 175)
  near('2 cans (400 g) chickpeas', 1200, 1400); near('1 large onion, chopped', 35, 50); near('4 egg whites', 60, 75); near('1 eggplant', 90, 130)
  near('1/2 tsp black pepper', 0, 0); near('salt', 0, 0); near('2-3 bananas', 200, 220); near('tuna/chicken salad', 90, 130); near('1 tsp cinnamon', 0, 0)
  expect(inIngredient('1 cup zorblax')).toBeNull()
})

test('a dish is worked out by the serving', () => {
  const bars = newRecipe({ title: 'Bars', ingredients: ['4 eggs', '100 g sugar', '1 cup zorblax'] })
  expect(inDish(bars)).toEqual({ kind: 'noServings' })
  const four = inDish({ ...bars, makes: 4 })
  expect(four).toMatchObject({ kind: 'known', unknown: ['zorblax'], isRough: false })
  expect(four.kind === 'known' && Math.round(four.serving.calories)).toBe(168)
  // No amounts at all: one plate, typical portions.
  expect(inDish(newRecipe({ title: 'Salad', ingredients: ['lettuce', 'avocado', 'salt'] }))).toMatchObject({ kind: 'known', isRough: true })
  expect(inDish(newRecipe({ title: 'Air', ingredients: [] }))).toEqual({ kind: 'noIngredients' })
})

test('a week adds up only the meals logged in it', () => {
  const eggs = newRecipe({ id: 'e', title: 'Eggs', makes: 1, ingredients: ['2 eggs'] })
  const meal = (id: string, day: string, recipeId: string | null = 'e') => ({ id, day, title: recipeId ? 'Eggs' : 'Pizza out', recipeId, photo: null })
  const book = [meal('1', '2026-12-20'), meal('2', '2026-12-20'), meal('3', '2026-12-26'), meal('4', '2026-12-27'), meal('5', '2026-12-22', null)].reduce(b.logMeal, b.saveRecipe(b.emptyBook(), eggs))
  const sum = summarize(book, weekOf('2026-12-23'))
  expect(sum).toMatchObject({ days: 2, counted: 3, notCounted: ['Pizza out'], noServings: [] })
  expect(Math.round(sum.total.calories)).toBe(429)
  expect(weekOf('2026-12-23')[0]).toBe('2026-12-20')
  expect([weekName('2026-12-23'), weekName('2026-12-31')]).toEqual(['Dec 20 – 26', 'Dec 27 – Jan 2'])
})

test("what's at home splits by space or comma", () => {
  expect(pantryNames('eggs spinach soy sauce rice')).toEqual(['eggs', 'spinach', 'soy sauce', 'rice'])
  expect(pantryNames('eggs, spinach, soy sauce, rice')).toEqual(['eggs', 'spinach', 'soy sauce', 'rice'])
  expect(pantryNames('red onion sweet potatoes olive oil greek yogurt peanut butter milk')).toEqual(['red onion', 'sweet potatoes', 'olive oil', 'greek yogurt', 'peanut butter', 'milk'])
  expect(pantryNames('Half a bag of spinach, 4 eggs and some rice')).toEqual(['spinach', 'eggs', 'rice'])
  expect(pantryNames('dragon fruit, eggs milk')).toEqual(['dragon fruit', 'eggs', 'milk'])
  expect(pantryNames('eggs noodles chicken stock bok choy cream cheese')).toEqual(['eggs', 'noodles', 'chicken stock', 'bok choy', 'cream cheese'])
  expect(pantryNames('  ')).toEqual([])
})
