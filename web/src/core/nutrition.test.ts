import { expect, test } from 'vitest'
import * as b from './book'
import { groupOf, summarize } from './nutrition'
import { pantryNames } from './pantry'
import { newRecipe } from './recipe'
import { weekName, weekOf } from './days'

test('ingredients land in the right food group', () => {
  const are = (group: string | null | undefined, ...texts: string[]) => { for (const t of texts) expect(groupOf(t), t).toBe(group) }
  are('veggies', 'Lettuce', 'red cabbage', '1 eggplant', 'sweet potato', 'corn', '2 bell peppers', 'mixed veggies', '1 cup cauliflower rice', '1 large onion, chopped')
  are('fruit', '2-3 bananas', 'frozen berries', '1/2 banana', 'dates')
  are('grains', '1/2 cup oats (45 g)', '200g noodles', 'crispy noodle bits', 'rice', '3 tbsp All Purpose Flour', 'corn tortillas')
  are('protein', '2 eggs', '4 egg whites', 'firm tofu', 'tuna/chicken salad', '2 tbsp smooth peanut butter', '2 cans (400 g) chickpeas', '2 tbsp chia seeds', 'black beans')
  are('dairy', '1 cup milk', 'cottage cheese', 'greek yogurt')
  are(null, 'salt', '1/2 tsp black pepper', '1 stick butter', '1 tbsp olive oil', 'soy sauce', 'garlic', 'scallion/cilantro', 'peanut oil', '1 cup melted dark chocolate chips', 'coconut milk', 'rice vinegar')
  are(undefined, '1 cup zorblax')
})

test('a trace of something is not a helping', () => {
  expect(groupOf('2 tbsp milk')).toBeNull()
  expect(groupOf('2 tbsp peanut butter', 8)).toBeNull()
  expect(groupOf('1/2 cup peanut butter', 4)).toBe('protein')
})

test('a week counts only the meals logged in it', () => {
  const eggs = newRecipe({ id: 'e', title: 'Eggs', makes: 1, ingredients: ['2 eggs'] })
  const meal = (id: string, day: string, recipeId: string | null = 'e') => ({ id, day, title: recipeId ? 'Eggs' : 'Pizza out', recipeId, photo: null })
  const book = [meal('1', '2026-12-20'), meal('2', '2026-12-20'), meal('3', '2026-12-26'), meal('4', '2026-12-27'), meal('5', '2026-12-22', null)].reduce(b.logMeal, b.saveRecipe(b.emptyBook(), eggs))
  const sum = summarize(book, weekOf('2026-12-23'))
  expect(sum).toEqual({ meals: 3, had: { veggies: 0, fruit: 0, grains: 0, protein: 3, dairy: 0 }, notCounted: ['Pizza out'], unknown: [] })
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
