import type { Recipe } from './recipe'
import { neat, units, valueOf } from './shopping'

/** Half, as written, double. */
export const sizes = [0.5, 1, 2] as const
export type Size = (typeof sizes)[number]

const number = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+\s*[½¼¾⅓⅔⅛⅜⅝⅞⅙⅚]|[½¼¾⅓⅔⅛⅜⅝⅞⅙⅚]|\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)`
const spelled = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const word = `(?:${spelled.slice(1).join('|')})\\b`
/** What's weighed or measured. A can isn't: two cans of 400 g are still 400 g each. */
const measure = String.raw`(?:grams?|g|kg|ml|l|oz|lbs?|pounds?|cups?|tbsp|tablespoons?|tsp|teaspoons?|sticks?)\b`

const lead = new RegExp(`^([\\s•~*-]*(?:(?:about|around|approx\\.?)\\s+)?)(${number}|${word})(?:(\\s*(?:-|–|to)\\s*)(${number}|${word}))?`, 'i')
const measured = new RegExp(`(?<![\\w./]|\\b(?:a|an|per|each)\\s)(${number})(\\s*)(${measure})`, 'gi')
const packs = new RegExp(`\\b(${number}|${word})(?=\\s+\\d+(?:\\.\\d+)?-(?:oz|g|ml|lb)\\b)`, 'gi')
const plus = new RegExp(`((?:\\+|\\bplus)\\s*)(${number})(\\s*)(${measure})`, 'gi')
const atEnd = new RegExp(`([\\s:(–-])(${number})(\\s*)(${measure})(\\)?)$`, 'i')

const plurals: Record<string, string> = Object.fromEntries([
  ...['cup', 'tablespoon', 'teaspoon', 'gram', 'pound', 'clove', 'can', 'pack', 'slice', 'stick', 'piece'].map((w) => [w, `${w}s`]),
  ['bunch', 'bunches'],
])
const foods: Record<string, string> = Object.fromEntries([
  ...['egg', 'onion', 'banana', 'carrot', 'lemon', 'lime', 'avocado', 'cucumber', 'scallion', 'apple', 'jalapeno'].map((w) => [w, `${w}s`]),
  ['tomato', 'tomatoes'], ['potato', 'potatoes'],
])

/** "1 cup" but "2 cups". Foods only when nothing follows, so "2 egg yolks" is left alone. */
function agree(text: string, n: number): string {
  return text.replace(/^(\s*)([a-z]+)(?=(.?))/i, (all, space: string, name: string, next: string) => {
    const list = !next || next === ',' ? { ...plurals, ...foods } : plurals
    const pair = Object.entries(list).find((p) => p.includes(name.toLowerCase()))
    return pair ? space + (n > 1 ? pair[1] : pair[0]) : all
  })
}

function read(text: string): number {
  const said = spelled.indexOf(text.toLowerCase())
  if (said > 0) return said
  return text.replace(/,/g, '').replace(/([½¼¾⅓⅔⅛⅜⅝⅞⅙⅚])/, ' $1').trim().split(/\s+/).reduce((sum, part) => sum + (valueOf(part) ?? 0), 0)
}

const amount = (text: string, by: number, unit = '') => neat(read(text) * by, units[unit.toLowerCase()])

/** "1/2 cup milk" doubled is "1 cup milk". Anything without an amount stays as it is. */
export function scaleIngredient(text: string, by: number): string {
  if (by === 1) return text
  const scaleMeasured = (_: string, n: string, space: string, unit: string) => `${amount(n, by, unit)}${space}${agree(unit, read(n) * by)}`
  const found = text.match(lead)
  if (!found) {
    return text
      .replace(atEnd, (_, before: string, n: string, space: string, unit: string, after: string) => before + scaleMeasured('', n, space, unit) + after)
      .replace(/(\s[x×]\s?)(\d+)$/i, (_, x: string, n: string) => x + neat(Number(n) * by))
  }
  const [all, before, from, to, upTo] = found
  const rest = text.slice(all.length)
  // "70% chocolate", "5-spice" and "00 flour" are names, not amounts.
  if (/^\s*%|^[\s-]*spice\b/i.test(rest) || !read(from)) return text
  const unit = rest.match(/^\s*([a-z]+)/i)?.[1] ?? ''
  const isMeasured = new RegExp(`^\\s*${measure}`, 'i').test(rest)
  const after = isMeasured
    ? rest.replace(measured, scaleMeasured).replace(packs, (n) => neat(read(n) * by))
    : rest.replace(plus, (_, joiner: string, n: string, space: string, u: string) => joiner + scaleMeasured('', n, space, u))
  const top = read(upTo ?? from) * by
  return `${before}${amount(from, by, unit)}${upTo ? to + amount(upTo, by, unit) : ''}${agree(after, top)}`
}

/** The recipe at the size it's set to, halved or doubled. The one that's saved keeps its own amounts. */
export const sized = (recipe: Recipe): Recipe => recipe.size === 1 ? recipe : {
  ...recipe,
  size: 1,
  makes: recipe.makes && recipe.makes * recipe.size,
  ingredients: recipe.ingredients.map((i) => scaleIngredient(i, recipe.size)),
}
