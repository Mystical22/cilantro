import { expect, test } from 'vitest'
import * as b from './book'
import { addOwn, addToGroceries, keepUp, ownItems, toggleDish } from './groceries'
import { mergeBooks } from './merge'
import { newRecipe } from './recipe'

const soup = newRecipe({ id: 'soup', title: 'Soup', ingredients: ['1 onion', '2 carrots'] }), stew = newRecipe({ id: 'stew', title: 'Stew', ingredients: ['2 onions'] })
const start = [soup, stew].reduce(b.saveRecipe, b.emptyBook())
const list = (book: b.Book) => book.groceries.map((g) => [g.name, g.amount, g.isInCart && 'x'].filter(Boolean).join(' '))
const tick = (book: b.Book, name: string) => ({ ...book, groceries: book.groceries.map((g) => (g.name === name ? { ...g, isInCart: true } : g)) })

test('the list follows the picked dishes, and what was typed in stays', () => {
  let book = addOwn(toggleDish(start, 'soup'), 'paper towels')
  expect(list(book)).toEqual(['onion 1', 'carrots 2', 'paper towels'])
  book = toggleDish(tick(tick(book, 'carrots'), 'paper towels'), 'stew')
  expect(list(book)).toEqual(['onion 3', 'carrots 2 x', 'paper towels x'])
  expect(list(toggleDish(toggleDish(book, 'soup'), 'stew'))).toEqual(['paper towels x'])
  const planned = b.addToPlan(book, [{ day: '2099-01-01', slot: 'dinner', recipeId: 'soup' }, { day: '2099-01-02', slot: 'dinner', recipeId: 'soup' }])
  expect(list(keepUp(book, planned))).toContain('paper towels x')
  expect(list(addToGroceries(addOwn(start, '2 onions'), 'soup'))).toEqual(['onion 1', 'carrots 2', 'onions 2'])
  expect(b.readBook(JSON.parse(JSON.stringify(book)))).toEqual(book)
})

test('typed and spoken items', () => {
  const names = (text: string) => ownItems(text).map((g) => `${g.amount} ${g.name}`.trim())
  expect(names('2 lemons, paper towels and oat milk')).toEqual(['2 lemons', 'paper towels', 'oat milk'])
  expect(names('eggs spinach soy sauce')).toEqual(['eggs', 'spinach', 'soy sauce'])
  expect(names('birthday candles')).toEqual(['birthday candles'])
  expect(names('1/2 lb shrimp')).toEqual(['1/2 lb shrimp'])
  expect(ownItems('milk')[0].aisle).toBe('Dairy and eggs')
  expect(list(addOwn(addOwn(start, 'milk'), 'milk, milk'))).toEqual(['milk'])
  expect(ownItems(' , ')).toEqual([])
})

test('typed items from two devices come together', () => {
  const base = addOwn(start, 'milk'), phone = addOwn(base, 'soap'), mac = addOwn(tick(base, 'milk'), 'foil')
  expect(list(mergeBooks(base, phone, mac)).sort()).toEqual(['foil', 'milk x', 'soap'])
  expect(list(mergeBooks(base, { ...base, groceries: [] }, base))).toEqual([])
  expect(list(mergeBooks(null, addOwn(b.emptyBook(), 'tea'), base)).sort()).toEqual(['milk', 'tea'])
  expect(list(mergeBooks(start, addOwn(toggleDish(start, 'soup'), 'soap'), toggleDish(start, 'stew'))).sort()).toEqual(['carrots 2', 'onions 3', 'soap'])
})
