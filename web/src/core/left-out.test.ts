import { expect, it } from 'vitest'
import { emptyBook, readBook, type Book } from './book'
import { clearGroceries, putBack, removeItem, setServings, toggleDish } from './groceries'
import { mergeBooks } from './merge'
import { newRecipe } from './recipe'

const book = (): Book => ({ ...emptyBook(), recipes: [
  newRecipe({ id: 'a', title: 'Eggs', ingredients: ['2 eggs', '1 tbsp butter'], makes: 1 }),
  newRecipe({ id: 'b', title: 'Rice', ingredients: ['1 cup rice'], makes: 1 }),
  newRecipe({ id: 'c', title: 'Omelet', ingredients: ['3 eggs'], makes: 1 }),
] })
const names = (b: Book) => b.groceries.map((g) => g.name)
const butter = (b: Book) => b.groceries.find((g) => g.name === 'butter')!

it('keeps a deleted item off the list when another dish is added', () => {
  let b = toggleDish(book(), 'a')
  b = removeItem(b, butter(b))
  b = toggleDish(b, 'b')
  expect(names(b)).not.toContain('butter')
  expect(names(b)).toContain('rice')
  expect(b.shopFor).toEqual(['a', 'b'])
})

it('brings it back when more is needed, on undo, and after clearing', () => {
  const full = toggleDish(book(), 'a'), item = butter(full)
  const b = removeItem(full, item)
  expect(names(setServings(b, 'a', 2))).toContain('butter')
  expect(putBack(b, item, full.groceries.indexOf(item))).toEqual(full)
  expect(names(toggleDish(clearGroceries(b), 'a'))).toContain('butter')
})

it('stays deleted on the other device, and in a saved book', () => {
  const base = toggleDish(book(), 'a'), mine = removeItem(base, butter(base))
  expect(names(mergeBooks(base, mine, base))).not.toContain('butter')
  expect(names(mergeBooks(base, base, mine))).not.toContain('butter')
  expect(names(mergeBooks(base, mine, toggleDish(base, 'b')))).toEqual(expect.not.arrayContaining(['butter']))
  expect(readBook(JSON.parse(JSON.stringify(mine)))).toEqual(mine)
})
