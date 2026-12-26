import { expect, test } from 'vitest'
import * as b from './book'
import { shopFor } from './groceries'
import { mergeBooks } from './merge'
import { newRecipe } from './recipe'
import { sampleBook } from '../samples'

const bars = newRecipe({ id: 'bars', title: 'Yogurt bars', ingredients: ['2 eggs'] })
const soup = newRecipe({ id: 'soup', title: 'Soup', ingredients: ['1 onion'], cookedOn: ['2026-12-01'] })
const cod = newRecipe({ id: 'cod', title: 'Cod', shelf: 'wantToTry' })
const start = b.readBook({ ...[bars, soup, cod].reduce(b.saveRecipe, b.emptyBook()), ranking: ['soup', 'bars'] })
const titles = (book: b.Book) => book.recipes.map((r) => r.title).sort()
const of = (book: b.Book, id: string) => b.findRecipe(book, id)!

test('changes on two devices both survive', () => {
  const phone = b.saveRecipe(b.saveRecipe(start, { ...bars, notes: 'less honey' }), newRecipe({ id: 'new1', title: 'Tacos' }))
  const mac = b.saveRecipe(b.saveRecipe(start, { ...bars, title: 'Baked yogurt bars', makes: 8 }), newRecipe({ id: 'new2', title: 'Curry' }))
  const both = mergeBooks(start, phone, mac)
  expect(of(both, 'bars')).toMatchObject({ title: 'Baked yogurt bars', notes: 'less honey', makes: 8 })
  expect(titles(both)).toEqual(['Baked yogurt bars', 'Cod', 'Curry', 'Soup', 'Tacos'])
})

test('a deleted recipe stays deleted, unless it was changed somewhere else', () => {
  const without = b.deleteRecipe(start, 'bars')
  expect(titles(mergeBooks(start, without, start))).toEqual(['Cod', 'Soup'])
  expect(titles(mergeBooks(start, start, without))).toEqual(['Cod', 'Soup'])
  expect(titles(mergeBooks(start, without, b.saveRecipe(start, { ...bars, notes: 'keep' })))).toContain('Yogurt bars')
})

test('cooking on two devices is kept, never doubled, and undo is respected', () => {
  const phone = b.markCooked(start, 'soup', '2026-12-05'), mac = b.markCooked(start, 'soup', '2026-12-06')
  expect(of(mergeBooks(start, phone, mac), 'soup').cookedOn).toEqual(['2026-12-01', '2026-12-05', '2026-12-06'])
  // The sync got through but this device never heard back, so it tries again.
  const arrived = b.saveRecipe(phone, { ...of(phone, 'soup'), notes: 'from the mac' })
  expect(of(mergeBooks(start, phone, arrived), 'soup').cookedOn).toEqual(['2026-12-01', '2026-12-05'])
  const twice = b.markCooked(phone, 'soup', '2026-12-05')
  expect(of(mergeBooks(phone, twice, phone), 'soup').cookedOn).toEqual(['2026-12-01', '2026-12-05', '2026-12-05'])
  const undone = b.undoCooked(phone, 'soup', { shelf: 'mine', wasRanked: true })
  expect(of(mergeBooks(phone, undone, phone), 'soup').cookedOn).toEqual(['2026-12-01'])
  expect(of(mergeBooks(start, b.markCooked(start, 'cod', '2026-12-06'), start), 'cod').shelf).toBe('mine')
})

test('rankings from two devices fit together', () => {
  const cooked = b.markCooked(start, 'cod', '2026-12-06')
  expect(mergeBooks(start, b.place(cooked, 'cod', 1), start).ranking).toEqual(['soup', 'cod', 'bars'])
  expect(mergeBooks(start, b.place(cooked, 'cod', 1), b.place(start, 'bars', 0)).ranking).toEqual(['bars', 'soup', 'cod'])
  expect(mergeBooks(start, start, { ...start, ranking: [] }).ranking).toEqual([])
})

test('a device that never synced adds to the account and never takes away', () => {
  expect(mergeBooks(null, b.emptyBook(), start)).toEqual(start)
  expect(mergeBooks(null, start, b.emptyBook())).toEqual(start)
  // Every new device has samples on it. They stay out of a book that's already there.
  expect(titles(mergeBooks(null, sampleBook(), start))).toEqual(titles(start))
  expect(mergeBooks(null, sampleBook(), start).meals).toEqual([])
  // The same backup on both devices doesn't double anything.
  const older = b.saveRecipe(start, { ...bars, title: 'Old name' })
  const met = mergeBooks(null, older, b.markCooked(start, 'soup', '2026-12-07'))
  expect(titles(met)).toEqual(titles(start))
  expect(of(met, 'soup').cookedOn).toEqual(['2026-12-01', '2026-12-07'])
})

test('plans and groceries come together', () => {
  const at = (day: string) => ({ day, slot: 'dinner' as const, recipeId: 'soup' })
  const phone = shopFor(b.addToPlan(start, [at('2027-01-01')]), ['soup'])
  const mac = shopFor(b.addToPlan(start, [at('2027-01-01'), at('2027-01-02')]), ['bars'])
  const ticked = { ...mac, groceries: mac.groceries.map((g) => ({ ...g, isInCart: true })) }
  const both = mergeBooks(start, phone, ticked)
  expect(both.plan.map((p) => p.day).sort()).toEqual(['2027-01-01', '2027-01-02'])
  expect(both.groceries.map((g) => [g.name, g.isInCart]).sort()).toEqual([['eggs', true], ['onion', false]])
  expect(mergeBooks(phone, { ...phone, groceries: [], shopFor: [] }, phone).groceries).toEqual([])
})

test('merging is steady: doing it again changes nothing, and a third device ends up the same', () => {
  const phone = b.saveRecipe(b.markCooked(start, 'bars', '2026-12-08'), newRecipe({ id: 'x', title: 'X' }))
  const mac = b.deleteRecipe(b.saveRecipe(start, { ...soup, notes: 'n' }), 'cod')
  const cloud = mergeBooks(start, phone, mac)
  expect(mergeBooks(cloud, cloud, cloud)).toEqual(cloud)
  expect(mergeBooks(start, start, cloud)).toEqual(cloud)
  expect(mergeBooks(mac, mac, cloud)).toEqual(cloud)
  expect(mergeBooks(start, phone, cloud).recipes).toEqual(cloud.recipes)
})
