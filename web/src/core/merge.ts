import { emptyBook, readBook, type Book } from './book'
import { shopFor } from './groceries'
import type { GroceryItem } from './shopping'
import { withoutSamples } from '../samples'

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Whichever side changed something wins. If both did, this device does, or the account when they've never met. */
function pick<T>(base: T | undefined, mine: T, theirs: T): T {
  if (base === undefined) return theirs
  return same(mine, base) ? theirs : mine
}

/** Keeps what either side added and leaves out what either side took away. */
function mergeSet(base: string[], mine: string[], theirs: string[]): string[] {
  const gone = new Set(base.filter((x) => !mine.includes(x) || !theirs.includes(x)))
  return [...new Set([...theirs, ...mine])].filter((x) => !gone.has(x))
}

/** The same, but the order matters: what's new on this device goes in right after what it followed here. */
function mergeOrder(base: string[], mine: string[], theirs: string[]): string[] {
  if (base.length && same(theirs, base)) return mine
  if (same(mine, base)) return theirs
  const kept = mergeSet(base, mine, theirs), order = theirs.filter((x) => kept.includes(x))
  mine.forEach((x, i) => {
    if (!kept.includes(x) || order.includes(x)) return
    const before = mine.slice(0, i).findLast((y) => order.includes(y))
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, x)
  })
  return order
}

/**
 * The same day can be in there twice, for two batches. When both sides added the same day it counts once,
 * since it's most likely one dinner, or a sync that was cut off and is trying again.
 */
function mergeDays(base: string[], mine: string[], theirs: string[]): string[] {
  const count = (list: string[], day: string) => list.filter((d) => d === day).length
  return [...new Set([...mine, ...theirs])].sort().flatMap((day) => {
    const b = count(base, day), m = count(mine, day), t = count(theirs, day)
    const left = m >= b && t >= b ? Math.max(m, t) : m <= b && t <= b ? Math.min(m, t) : m + t - b
    return Array<string>(left).fill(day)
  })
}

/** Something deleted on one side but changed on the other is kept: better one too many than one lost. */
function mergeItems<T extends { id: string }>(base: T[], mine: T[], theirs: T[], both: (base: T | undefined, mine: T, theirs: T) => T): T[] {
  const find = (list: T[], id: string) => list.find((x) => x.id === id)
  const ids = [...new Set([...theirs, ...mine].map((x) => x.id))]
  return ids.flatMap((id) => {
    const b = find(base, id), m = find(mine, id), t = find(theirs, id)
    if (m && t) return [same(m, t) ? t : both(b, m, t)]
    const only = (m ?? t)!
    return b && same(b, only) ? [] : [only]
  })
}

function mergeFields<T extends object>(base: T | undefined, mine: T, theirs: T): T {
  return Object.fromEntries(Object.keys({ ...theirs, ...mine }).map((k) => {
    const key = k as keyof T
    return [k, pick(base?.[key], mine[key], theirs[key])]
  })) as T
}

function mergeOwn(base: Book, mine: Book, theirs: Book): GroceryItem[] {
  const items = (book: Book) => book.groceries.filter((g) => g.isOwn).map((g) => ({ ...g, id: `${g.name}|${g.amount}` }))
  return mergeItems(items(base), items(mine), items(theirs), mergeFields).map(({ id, ...g }) => g)
}

/**
 * Puts together the book on this device and the one in the account. `base` is what they both
 * looked like the last time they met, or null if they never have.
 */
export function mergeBooks(base: Book | null, mine: Book, theirs: Book): Book {
  // A new device starts with samples, and those shouldn't end up in someone's own book.
  if (!base) mine = withoutSamples(mine)
  const b = base ?? emptyBook()
  const recipes = mergeItems(b.recipes, mine.recipes, theirs.recipes, (old, m, t) => ({
    ...mergeFields(old, m, t),
    cookedOn: mergeDays(old?.cookedOn ?? [], m.cookedOn, t.cookedOn),
    shelf: old ? pick(old.shelf, m.shelf, t.shelf) : m.shelf === 'mine' ? m.shelf : t.shelf,
  }))
  const merged: Book = {
    ...theirs,
    recipes,
    ranking: mergeOrder(b.ranking, mine.ranking, theirs.ranking),
    meals: mergeItems(b.meals, mine.meals, theirs.meals, mergeFields),
    plan: mergeItems(b.plan, mine.plan, theirs.plan, mergeFields),
    pantry: base ? pick(b.pantry, mine.pantry, theirs.pantry) : theirs.pantry || mine.pantry,
    eaters: base ? pick(b.eaters, mine.eaters, theirs.eaters) : theirs.eaters,
  }
  // A dish planned for the same meal on both devices is one dish.
  merged.plan = merged.plan.filter((p, i, all) => all.findIndex((q) => q.day === p.day && q.slot === p.slot && q.recipeId === p.recipeId) === i)

  // Things typed in by hand are kept from both, whatever happens to the rest of the list.
  const own = mergeOwn(b, mine, theirs), withOwn = (list: GroceryItem[]) => [...list.filter((g) => !g.isOwn), ...own]
  const list = (book: Book) => [book.shopFor, book.extraServings, book.leftOut, book.groceries.filter((g) => !g.isOwn)]
  const isEmpty = (book: Book) => !book.groceries.some((g) => !g.isOwn)
  if (base ? same(list(mine), list(b)) : isEmpty(mine)) return readBook({ ...merged, shopFor: theirs.shopFor, extraServings: theirs.extraServings, leftOut: theirs.leftOut, groceries: withOwn(theirs.groceries) })
  if (base ? same(list(theirs), list(b)) : isEmpty(theirs)) return readBook({ ...merged, shopFor: mine.shopFor, extraServings: mine.extraServings, leftOut: mine.leftOut, groceries: withOwn(mine.groceries) })
  // The list changed on both, so it's made again. What's in either basket stays there.
  const ticked = [...withOwn([...mine.groceries, ...theirs.groceries].filter((g) => g.isInCart))]
  const extraServings = Object.fromEntries([...new Set([...mine.shopFor, ...theirs.shopFor])].map((id) => {
    const m = mine.extraServings[id], t = theirs.extraServings[id]
    return [id, m === b.extraServings[id] ? t : m]
  }))
  const known = readBook({ ...merged, shopFor: mergeSet(b.shopFor, mine.shopFor, theirs.shopFor), extraServings, leftOut: mergeSet(b.leftOut, mine.leftOut, theirs.leftOut), groceries: ticked })
  return shopFor(known, known.shopFor)
}
