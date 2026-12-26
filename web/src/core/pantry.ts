import type { Recipe } from './recipe'
import { aisleOf } from './shopping'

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

/** Words that belong to the one after them: "red onion", "sour cream". */
const describes = new Set(('red green yellow orange white black brown purple dark light baby sweet sour spring bell bok pak dried frozen canned smoked roasted ' +
  'rolled instant steel greek plain all purpose self raising rising firm silken soft extra virgin unsalted salted heavy double whipping whole skim wheat ' +
  'cottage goat blue cheddar swiss ice baking kidney pinto navy cannellini garbanzo refried cherry napa romaine iceberg corned sun lean wild smoky ' +
  'veg vegetable olive neutral cooking ground sea kosher boneless skinless garam cream-cheese').split(' '))
/** Words that belong to the one before them: "soy sauce", "chicken stock". */
const belongs = new Set('sauce paste powder oil vinegar stock broth syrup extract seed flake flour noodle starch juice zest breast thigh wing leg mince chip crumb tortilla sprout choy choi masala leaf leave crisp curd'.split(' '))
const pairs = new Set(['cream cheese', 'peanut butter', 'almond butter', 'cashew butter', 'coconut milk', 'almond milk', 'oat milk', 'soy milk', 'rice milk', 'coconut cream', 'coconut water', 'condensed milk', 'evaporated milk', 'rice cake', 'fish cake', 'rice paper', 'tomato puree'])

/** Splits "eggs spinach soy sauce" and "eggs, spinach, soy sauce" the same way. */
export function pantryNames(text: string): string[] {
  const hasCommas = /[,;\n]/.test(text.trim())
  return text.replaceAll(/\band\b|&/gi, ',').split(/[,;\n]/).flatMap((part) => {
    const all = (part.match(/\p{L}+(?:['-]\p{L}+)*/gu) ?? []).filter((w) => !filler.has(singular(w.toLowerCase())))
    // Next to commas, a short name that isn't familiar is one thing: "dragon fruit".
    if (hasCommas && all.length <= 3 && all.some((w) => aisleOf(w) === 'Other' && !describes.has(w.toLowerCase()) && !belongs.has(singular(w.toLowerCase())))) return all.length ? [all.join(' ')] : []
    return all.reduce<string[][]>((items, word) => {
      const last = items.at(-1), before = last?.at(-1)?.toLowerCase(), now = singular(word.toLowerCase())
      const isOne = before && (describes.has(before) || pairs.has(`${singular(before)} ${now}`) || (belongs.has(now) && singular(before) === before))
      if (isOne) last!.push(word)
      else items.push([word])
      return items
    }, []).map((item) => item.join(' '))
  })
}
export const pantryItems = (text: string) => pantryNames(text).map(words).filter((w) => w.size > 0)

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

export function missing(recipe: Recipe, pantry: string, items = pantryItems(pantry)): string[] {
  return recipe.ingredients.filter((i) => !covers(i, items))
}
