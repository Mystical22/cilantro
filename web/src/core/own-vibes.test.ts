import { expect, it } from 'vitest'
import { emptyBook, readBook } from './book'
import { planWeek } from './plan'
import { facts, newRecipe, readVibe, vibesIn } from './recipe'

const soup = newRecipe({ id: 'a', title: 'Miso soup', ingredients: ['1 tbsp miso'], steps: ['Stir'], vibes: ['dinner', 'soup'] })

it('keeps made-up categories when a book is opened again', () => {
  const book = readBook({ ...emptyBook(), recipes: [{ ...soup, vibes: ['soup', 'Dinner', 'Soup', ' ', 7] }] })
  expect(book.recipes[0].vibes).toEqual(['dinner', 'soup'])
})

it('lists them after the usual ones for as long as a recipe has them', () => {
  expect(vibesIn([soup]).slice(-2)).toEqual(['drink', 'soup'])
  expect(vibesIn([])).not.toContain('soup')
})

it('reads naturally in the short description', () => {
  expect(facts({ ...soup, vibes: ['lunch', 'dinner', 'soup'], minutes: 5 })).toBe('lunch or dinner, soup, 5 min')
})

it('uses the category that is already there, however it is typed', () => {
  expect(readVibe('  SOUP ', vibesIn([soup]))).toBe('soup')
  expect(readVibe('Lunch')).toBe('lunch')
  expect(readVibe('   ')).toBe('')
})

it('can still plan a recipe that only has a made-up category', () => {
  const only = { ...soup, vibes: ['soup'] }
  const dessert = newRecipe({ id: 'b', title: 'Cake', ingredients: ['1 egg'], steps: ['Bake'], vibes: ['dessert'] })
  expect(planWeek({ ...emptyBook(), recipes: [dessert, only] }, 1, '', 0, 'dinner')[0].id).toBe('a')
})
