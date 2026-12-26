import { expect, test } from 'vitest'
import * as b from './book'
import { addOwn, addToGroceries, clearGroceries, keepUp, listPlanned, moreEaters, notListed, ownItems, restoreGroceries, servingsListed, setServings, toggleDish } from './groceries'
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

test('servings are counted by hand and with the plan', () => {
  const bars = newRecipe({ id: 'bars', title: 'Bars', makes: 8, ingredients: ['500g yogurt'] })
  const step = (book: b.Book, edit: (book: b.Book) => b.Book) => keepUp(book, edit(book))
  const count = (book: b.Book, id = 'bars') => servingsListed(book, b.findRecipe(book, id)!)
  const plan = (day: string) => (book: b.Book) => { const next = b.addToPlan(book, [{ day, slot: 'dinner', recipeId: 'bars' }]); return listPlanned(next, next.plan) }
  let book = b.saveRecipe(start, bars)
  expect(count(book)).toBe(0)
  // One batch is enough until the ninth serving.
  book = step(book, (x) => setServings(x, 'bars', 1))
  expect([count(book), list(book)]).toEqual([1, ['yogurt 500 g']])
  expect(list(step(book, (x) => setServings(x, 'bars', 9)))).toEqual(['yogurt 1000 g'])
  // The one added by hand covers the planned one. Another on top stays when the meal comes off again.
  expect(count(step(book, plan('2099-01-01')))).toBe(1)
  expect(count(step(step(book, (x) => setServings(x, 'bars', 3)), plan('2099-01-01')))).toBe(3)
  const planned = step(step(book, plan('2099-01-01')), (x) => setServings(x, 'bars', 2))
  expect(count(planned)).toBe(2)
  // Servings are per person, and the ingredients grow with everyone who's eating.
  const forFive = step(planned, (x) => ({ ...x, eaters: 5 }))
  expect([count(forFive), list(forFive)]).toEqual([2, ['yogurt 1000 g']])
  expect(count(step(planned, (x) => b.removeFromPlan(x, x.plan.map((p) => p.id))))).toBe(1)
  // Fewer than planned.
  const fewer = step(step(step(b.saveRecipe(start, bars), plan('2099-01-01')), plan('2099-01-02')), (x) => setServings(x, 'bars', 1))
  expect(count(fewer)).toBe(1)
  expect(step(fewer, (x) => b.removeFromPlan(x, [x.plan[0].id])).shopFor).toEqual([])
  // None takes it off, and starting again starts from one.
  const none = step(planned, (x) => setServings(x, 'bars', 0))
  expect([count(none), none.groceries, none.extraServings]).toEqual([0, [], {}])
  expect(count(step(none, (x) => setServings(x, 'bars', 1)))).toBe(1)
  // Without its servings each one is a batch, and the button on a card adds a whole batch.
  expect(list(setServings(start, 'soup', 3))).toEqual(['onion 3', 'carrots 6'])
  expect(count(addToGroceries(b.saveRecipe(start, bars), 'bars'))).toBe(8)
  // Saved books keep it, and older ones read as before.
  expect(b.readBook(JSON.parse(JSON.stringify(planned)))).toEqual(planned)
  const { extraServings, ...older } = toggleDish(start, 'soup')
  expect(count(b.readBook(older), 'soup')).toBe(1)
  expect(b.readBook({ ...planned, extraServings: { bars: 'x', gone: 3 } }).extraServings).toEqual({})
})

test('servings from two devices come together', () => {
  const base = setServings(setServings(start, 'soup', 2), 'stew', 2)
  const phone = setServings(base, 'soup', 5), mac = setServings(base, 'stew', 4)
  expect(mergeBooks(base, phone, mac).extraServings).toEqual({ soup: 5, stew: 4 })
  expect(list(mergeBooks(base, phone, mac)).sort()).toEqual(['carrots 10', 'onion 13'])
  expect(mergeBooks(base, base, mac).extraServings).toEqual({ soup: 2, stew: 4 })
  expect(mergeBooks(null, base, start).extraServings).toEqual({ soup: 2, stew: 2 })
})

test('a planned week goes on the list when asked', () => {
  const on = (day: string, recipeId: string) => ({ day, slot: 'dinner' as const, recipeId })
  const step = (book: b.Book, edit: (book: b.Book) => b.Book) => keepUp(book, edit(book))
  const count = (book: b.Book, id: string) => servingsListed(book, b.findRecipe(book, id)!)
  const bare = b.saveRecipe(start, newRecipe({ id: 'bare', title: 'Bare' }))
  const planned = step(bare, (x) => b.addToPlan(x, [on('2099-01-01', 'soup'), on('2099-01-02', 'soup'), on('2099-01-03', 'bare'), on('2099-01-20', 'stew'), on('2020-01-01', 'stew')]))
  expect([planned.shopFor, planned.groceries]).toEqual([[], []])
  const week = planned.plan.filter((p) => p.day < '2099-01-08')
  // Not the week after, days that are over, or dishes without ingredients.
  let book = step(planned, (x) => listPlanned(x, week))
  expect([book.shopFor, count(book, 'soup'), list(book)]).toEqual([['soup'], 2, ['onion 2', 'carrots 4']])
  expect(notListed(book, book.plan).map((p) => p.day)).toEqual(['2099-01-20'])
  expect(step(book, (x) => listPlanned(x, x.plan.slice(0, 3)))).toEqual(book)
  // A new dish waits for the button, a moved one stays on, and a removed one comes off.
  const more = step(book, (x) => b.addToPlan(x, [on('2099-01-04', 'soup')]))
  expect([count(more, 'soup'), notListed(more, more.plan).length]).toEqual([2, 2])
  expect(count(step(book, (x) => b.movePlanned(x, x.plan[0].id, '2099-01-05', 'lunch')), 'soup')).toBe(2)
  expect(count(step(book, (x) => b.removeFromPlan(x, [x.plan[0].id])), 'soup')).toBe(1)
  // Taken off in the grocery run, or with the whole list, it can be added again.
  for (const off of [setServings(book, 'soup', 0), clearGroceries(book)]) expect([notListed(off, off.plan).length, off.groceries]).toEqual([3, []])
  expect(restoreGroceries(clearGroceries(book), book)).toEqual(book)
  // Older books had everything planned on the list.
  const old = JSON.parse(JSON.stringify(book)); old.plan.forEach((p: any) => { delete p.isListed })
  expect(b.readBook(old).plan.map((p) => p.isListed)).toEqual([true, true, false, false, false])
  expect(b.readBook(JSON.parse(JSON.stringify(book)))).toEqual(book)
})

test('cooking for more people says what it does', () => {
  const bars = newRecipe({ id: 'bars', title: 'Bars', makes: 8, ingredients: ['500g yogurt'] })
  const step = (book: b.Book, edit: (book: b.Book) => b.Book) => keepUp(book, edit(book))
  const says = (book: b.Book, ...ids: string[]) => moreEaters(book, ids.map((id) => b.findRecipe(book, id)!))
  let book = setServings(setServings(b.saveRecipe(start, bars), 'soup', 1), 'bars', 1)
  expect(says(book, 'soup', 'bars')).toBe('')
  book = step(book, (x) => ({ ...x, eaters: 2 }))
  expect(list(book)).toEqual(['onion 2', 'carrots 4', 'yogurt 500 g'])
  expect(says(book, 'soup')).toBe('Ingredients doubled.')
  expect(says(book)).toBe('Ingredients doubled.')
  expect(says(book, 'soup', 'bars')).toBe('Ingredients doubled. Bars only needs one batch.')
  expect(says(book, 'bars')).toBe('Bars only needs one batch.')
  expect(says({ ...book, eaters: 3 }, 'soup')).toBe('Ingredients tripled.')
  expect(says({ ...book, eaters: 4 }, 'soup')).toBe('Ingredients times 4.')
  expect(list(step(book, (x) => ({ ...x, eaters: 1 })))).toEqual(['onion 1', 'carrots 2', 'yogurt 500 g'])
})

test('cooking for two never counts twice, whatever the order', () => {
  type Edit = (book: b.Book) => b.Book
  const plan: Edit = (x) => b.addToPlan(x, [{ day: '2099-01-01', slot: 'dinner', recipeId: 'soup' }])
  const addWeek: Edit = (x) => listPlanned(x, x.plan), forTwo: Edit = (x) => ({ ...x, eaters: 2 }), forOne: Edit = (x) => ({ ...x, eaters: 1 })
  const byHand: Edit = (x) => setServings(x, 'soup', 1), fromCard: Edit = (x) => addToGroceries(x, 'soup')
  const run = (...edits: Edit[]) => list(edits.reduce((x, edit) => keepUp(x, edit(x)), start))
  for (const order of [
    [plan, addWeek, forTwo], [plan, forTwo, addWeek], [forTwo, plan, addWeek], [plan, forTwo, addWeek, addWeek, forTwo],
    [byHand, forTwo, plan, addWeek], [fromCard, plan, forTwo, addWeek], [forTwo, fromCard, plan, addWeek], [plan, addWeek, fromCard, forTwo],
    [plan, addWeek, forTwo, forOne, forTwo], [plan, forTwo, addWeek, clearGroceries, addWeek],
  ]) expect(run(...order)).toEqual(['onion 2', 'carrots 4'])
})
