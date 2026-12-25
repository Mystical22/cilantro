import type { Recipe } from './recipe'

/** Compares ingredients by their words. */
const filler = new Set(
  ('a an of the some few half bag box can tin jar bunch pack piece cup tbsp tsp tablespoon teaspoon g kg ml l oz lb ' +
    'pound gram clove fresh large small medium big about approx lot little left leftover chopped sliced diced minced melted ' +
    'drained smooth pure to taste for or i have my bit handful pinch slice one two three four five six couple several').split(' '),
)
const staples = new Set(['salt', 'pepper', 'water', 'oil'])
const plain = new Set('veg vegetable olive neutral cooking black white ground sea kosher cold warm hot boiling'.split(' '))

function singular(word: string) {
  if (word.length > 4 && word.endsWith('oes')) return word.slice(0, -2)
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

export const words = (text: string) =>
  new Set((text.toLowerCase().match(/\p{L}+/gu) ?? []).map(singular).filter((w) => !filler.has(w)))

/** Splits "eggs, half a bag of spinach and rice" into separate items. */
export const pantryItems = (text: string) =>
  text.replaceAll(/ and /gi, ',').split(/[,;\n]/).map(words).filter((w) => w.size > 0)

/** Salt, pepper, water and cooking oil are always around. Bell peppers aren't. */
const isStaple = (wanted: Set<string>) =>
  [...wanted].some((w) => staples.has(w)) && [...wanted].every((w) => staples.has(w) || plain.has(w))

export function covers(ingredient: string, items: Set<string>[]): boolean {
  // "tuna/chicken" means either one will do.
  return ingredient.split(/(?<=\p{L})\/(?=\p{L})/u).some((option) => {
    const wanted = words(option)
    return wanted.size === 0 || isStaple(wanted) || items.some((have) => have.isSubsetOf(wanted) || wanted.isSubsetOf(have))
  })
}

export function missing(recipe: Recipe, pantry: string): string[] {
  const items = pantryItems(pantry)
  return recipe.ingredients.filter((i) => !covers(i, items))
}
