import { expect, test } from 'vitest'
import * as b from './book'
import { foodIn, slices, summarize } from './nutrition'
import { pantryNames } from './pantry'
import { newRecipe } from './recipe'
import { weekName, weekOf } from './days'

test('ingredients land in the right food group', () => {
  const are = (group: string | null | undefined, ...texts: string[]) => { for (const t of texts) { const food = foodIn(t); expect(food ? food.group : food, t).toBe(group) } }
  are('veggies', 'Lettuce', 'red cabbage', '1 eggplant', 'sweet potato', 'corn', '2 bell peppers', 'mixed veggies', '1 cup cauliflower rice', '1 large onion, chopped')
  are('fruit', '2-3 bananas', 'frozen berries', '1/2 banana', 'dates')
  are('grains', '1/2 cup oats (45 g)', '200g noodles', 'crispy noodle bits', 'rice', '3 tbsp All Purpose Flour', 'corn tortillas')
  are('protein', '2 eggs', '4 egg whites', 'firm tofu', 'tuna/chicken salad', '2 tbsp smooth peanut butter', '2 cans (400 g) chickpeas', '2 tbsp chia seeds', 'black beans')
  are('dairy', '1 cup milk', 'cottage cheese', 'greek yogurt')
  are(null, 'salt', '1/2 tsp black pepper', '1 stick butter', '1 tbsp olive oil', 'soy sauce', 'garlic', 'scallion/cilantro', 'peanut oil', '1 cup melted dark chocolate chips', 'coconut milk', 'rice vinegar')
  are(undefined, '1 cup zorblax')
})

test('a trace of something is not a helping', () => {
  expect(foodIn('2 tbsp milk')).toBeNull()
  expect(foodIn('2 tbsp peanut butter', 8)).toBeNull()
  expect(foodIn('1/2 cup peanut butter', 4)).toEqual({ group: 'protein', name: 'peanut butter' })
})

test('a week counts only the meals logged in it', () => {
  const eggs = newRecipe({ id: 'e', title: 'Eggs', makes: 1, ingredients: ['2 eggs'] })
  const meal = (id: string, day: string, recipeId: string | null = 'e') => ({ id, day, title: recipeId ? 'Eggs' : 'Pizza out', recipeId, photo: null })
  const book = [meal('1', '2026-12-20'), meal('2', '2026-12-20'), meal('3', '2026-12-26'), meal('4', '2026-12-27'), meal('5', '2026-12-22', null)].reduce(b.logMeal, b.saveRecipe(b.emptyBook(), eggs))
  const sum = summarize(book, weekOf('2026-12-23'))
  expect(sum).toMatchObject({ meals: 3, share: { veggies: 0, fruit: 0, grains: 0, protein: 100, dairy: 0 }, notCounted: ['Pizza out'], unknown: [] })
  expect(sum.foods.protein).toEqual([{ name: 'eggs', meals: 3 }])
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

test('a dish counts each food once, and the slices make 100', () => {
  const dish = newRecipe({ id: 'd', title: 'Tofu', ingredients: ['silken tofu', 'firm tofu', '2 eggs', 'tomato'] })
  const sum = summarize(b.logMeal(b.saveRecipe(b.emptyBook(), dish), { id: '1', day: '2026-12-20', title: 'Tofu', recipeId: 'd', photo: null }), ['2026-12-20'])
  // Eggs, tofu and tomato: two of the three are protein.
  expect(sum.share).toEqual({ veggies: 33, fruit: 0, grains: 0, protein: 67, dairy: 0 })
  expect(sum.foods.protein).toEqual([{ name: 'eggs', meals: 1 }, { name: 'tofu', meals: 1 }])
  const of = (...meals: number[]) => slices(meals.map((m, i) => ({ name: `${i}`, meals: m })))
  expect(of(1, 1, 1).map((s) => s.percent)).toEqual([34, 33, 33])
  expect(of(3, 2, 2, 1, 1, 1, 1).map((s) => [s.name, s.percent])).toEqual([['0', 28], ['1', 18], ['2', 18], ['3', 9], ['everything else', 27]])
  expect(of(3, 2, 2, 1, 1, 1, 1)[4].of).toEqual(['4', '5', '6'])
  expect(of(4).map((s) => s.percent)).toEqual([100])
})
