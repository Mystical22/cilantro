import { planFor, type Book, type NewPlannedMeal, type Slot } from './book'
import { addDays, today } from './days'
import { missing, words } from './pantry'
import { needsRecipe, usualVibes, vibes, type Recipe } from './recipe'

/** Finds a dish for every chosen meal that has nothing planned yet. Days that are over are left alone. */
export function fillWeek(book: Book, days: string[], meals: Slot[], wishes: string, shuffle = 0): NewPlannedMeal[] {
  const used = new Set(book.plan.filter((p) => days.includes(p.day)).map((p) => p.recipeId))
  return meals.flatMap((slot, i) => {
    const free = days.filter((day) => day >= today() && !planFor(book, day, slot).length)
    const picks = planWeek(book, free.length, wishes, shuffle + i * 5, slot, used)
    picks.forEach((r) => used.add(r.id))
    return picks.map((recipe, j) => ({ day: free[j], slot, recipeId: recipe.id }))
  })
}

/**
 * Picks one recipe a day. It likes recipes that match the wishes, use what's at home
 * and haven't been cooked this week. `shuffle` gives a different plan each time it goes up.
 */
export function planWeek(book: Book, days: number, wishes: string, shuffle = 0, slot?: Slot, used = new Set<string>()): Recipe[] {
  const [wanted, unwanted] = readWishes(wishes)
  const isQuick = /\b(quick|fast|easy|short)\b/i.test(wishes)
  const mealTypes = vibes.filter((v) => new RegExp(`\\b${v}s?\\b`, 'i').test(wishes))
  const lastWeek = addDays(today(), -7)

  const usable = book.recipes.filter((r) => {
    const about = words([r.title, ...r.ingredients].join(' '))
    return (!needsRecipe(r) || r.link !== '') && ![...unwanted].some((w) => about.has(w))
  })
  const scored = usable.map((recipe, i) => {
    const about = words([recipe.title, ...recipe.ingredients].join(' '))
    const usual = usualVibes(recipe)
    let score = [...wanted].filter((w) => about.has(w)).length * 4
    if (mealTypes.length) score += mealTypes.some((v) => recipe.vibes.includes(v)) ? 5 : -5
    else if (usual.length && usual.every((v) => v === 'dessert' || v === 'snack' || v === 'drink')) score -= 5
    if (slot && usual.length) score += recipe.vibes.includes(slot) ? 6 : -6
    if (used.has(recipe.id)) score -= 3
    if (isQuick && recipe.minutes) score += recipe.minutes <= 30 ? 3 : -3
    if (book.pantry.trim() && recipe.ingredients.length) {
      score += 3 * (1 - missing(recipe, book.pantry).length / recipe.ingredients.length)
    }
    if (recipe.cookedOn.some((day) => day >= lastWeek)) score -= 2
    // A small nudge that changes with every shuffle.
    score += ((i * 7 + shuffle * 11) % 13) / 13 * 2.5
    return { recipe, score }
  })
  const sorted = scored.sort((a, b) => b.score - a.score).map((s) => s.recipe)
  // Repeating a good breakfast beats curry in the morning.
  const fitting = slot ? sorted.filter((r) => !usualVibes(r).length || r.vibes.includes(slot)) : []
  const best = fitting.length ? fitting : sorted
  return best.length ? Array.from({ length: days }, (_, i) => best[i % best.length]) : []
}

const chatter = new Set('quick fast easy short use up want something with please dinner lunch breakfast dessert snack drink meal and need more lot cook recipe food'.split(' '))

/** "use up the spinach, no tofu" becomes wanted: spinach, unwanted: tofu. */
function readWishes(wishes: string): [Set<string>, Set<string>] {
  const unwanted = new Set<string>()
  const rest = wishes.replace(/\b(?:no|without|not)\s+(\p{L}+)/giu, (_, word: string) => {
    for (const w of words(word)) unwanted.add(w)
    return ' '
  })
  return [new Set([...words(rest)].filter((w) => !chatter.has(w))), unwanted]
}
