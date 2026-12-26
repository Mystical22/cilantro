import { householdDrawing } from './household'
import { covers, missing, pantryItems, words } from './pantry'
import type { Recipe } from './recipe'

export interface GroceryItem {
  name: string
  amount: string
  aisle: string
  isInCart: boolean
  /** Typed in by hand, so it stays when the dishes change. */
  isOwn?: true
}

export interface Amount {
  number: number | null
  unit: string
  name: string
}

export const units: Record<string, string> = {
  g: 'g', gram: 'g', grams: 'g', kg: 'kg', ml: 'ml', l: 'l', oz: 'oz', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  cup: 'cup', cups: 'cup', tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  clove: 'clove', cloves: 'clove', can: 'can', cans: 'can', pack: 'pack', packs: 'pack', bunch: 'bunch', slice: 'slice', slices: 'slice',
}
const fractions: Record<string, number> = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8, '⅙': 1 / 6, '⅚': 5 / 6 }

export function valueOf(text: string): number | null {
  if (text in fractions) return fractions[text]
  if (/^\d*\.?\d+$/.test(text)) return Number(text)
  const [, top, bottom] = text.match(/^(\d+)\/(\d+)$/) ?? []
  return Number(bottom) ? Number(top) / Number(bottom) : null
}

/** "1 1/2 cups of milk" becomes 1.5, cup, milk. */
export function parseAmount(ingredient: string): Amount {
  const parts = ingredient
    .toLowerCase()
    .replace(/^[\s•~*-]+/, '')
    // "onion, finely chopped (optional)" is still just an onion at the shop.
    .replace(/\(.*?\)/g, ' ')
    .replace(/(\p{L}),.*$/u, '$1')
    .replace(/[½¼¾⅓⅔⅛⅜⅝⅞⅙⅚]/g, (sign) => ` ${fractions[sign]} `)
    .replace(/(\d)(\p{L})/gu, '$1 $2')
    .split(/\s+/)
    .filter(Boolean)
  let number: number | null = null
  let value: number | null
  while (parts.length && (value = valueOf(parts[0])) !== null) {
    number = (number ?? 0) + value
    parts.shift()
  }
  const unit = number === null ? undefined : units[parts[0]?.replace(/[.,]$/, '')]
  if (unit) parts.shift()
  if (parts[0] === 'of') parts.shift()
  return { number, unit: unit ?? '', name: parts.join(' ') }
}

const keyOf = (name: string) => [...words(name)].sort().join(' ')

/** 0.33 reads better as 1/3. */
export function neat(n: number, unit = ''): string {
  if (['g', 'kg', 'ml', 'l'].includes(unit)) return String(Math.round(n * 100) / 100)
  const whole = Math.floor(n + 0.01)
  const part = ['1/8', '1/6', '1/4', '1/3', '3/8', '1/2', '5/8', '2/3', '3/4', '5/6', '7/8'].find((f) => Math.abs(valueOf(f)! - (n - whole)) < 0.01)
  return part ? `${whole || ''} ${part}`.trim() : String(Math.round(n * 100) / 100)
}

/** Different units can't be added, so they're listed side by side: "200 g + 1 cup". */
function total(amounts: Amount[]): string {
  const sums = new Map<string, number>()
  for (const { number, unit } of amounts) if (number !== null) sums.set(unit, (sums.get(unit) ?? 0) + number)
  return [...sums].map(([unit, n]) => `${neat(n, unit)} ${unit}`.trim()).join(' + ')
}

/** Puts two lists together, adding up what's on both. */
export function joinLists(first: GroceryItem[], second: GroceryItem[]): GroceryItem[] {
  const added = new Map(second.map((g) => [keyOf(g.name), g]))
  const joined = first.map((g) => {
    const more = added.get(keyOf(g.name))
    if (!more) return g
    added.delete(keyOf(g.name))
    return { ...g, amount: total(`${g.amount} + ${more.amount}`.split(' + ').map(parseAmount)) }
  })
  return [...joined, ...added.values()]
}

/** Adds up everything the recipes need that isn't at home. */
export function shoppingList(recipes: Recipe[], pantry: string): GroceryItem[] {
  const home = pantryItems(pantry)
  const found = new Map<string, Amount[]>()
  for (const ingredient of recipes.flatMap((r) => r.ingredients)) {
    if (covers(ingredient, home)) continue
    const amount = parseAmount(ingredient)
    const key = keyOf(amount.name)
    found.set(key, [...(found.get(key) ?? []), amount])
  }
  return [...found.values()].map((amounts) => ({
    name: amounts[0].name,
    amount: total(amounts),
    aisle: aisleOf(amounts[0].name),
    isInCart: false,
  }))
}

export const aisles = ['Produce', 'Meat and fish', 'Dairy and eggs', 'Bakery', 'Pantry', 'Frozen', 'Other']

/** Checked in order, so "peanut butter" is Pantry before "butter" is Dairy. */
const shelves: [string, string][] = [
  ['Frozen', 'frozen|ice ?cream|gelato|sorbet|popsicle|(?:dumpling|gyoza|wonton)s?(?! (?:wrapper|skin))|pot ?sticker|mandu\\b|shumai|french fries|tater tots|hash browns|waffle|ice\\b'],
  ['Pantry', '(?:canned|tinned) |nori\\b|seaweed|kelp|kombu\\b|wakame|capers|pesto|raisin|dates?\\b|couscous|pancake mix|nutella|boba\\b|tapioca pearl|star anise|rice paper|(?:\\w+ )?(?:broth|stock)\\b|(?:orange|apple|grape|tomato|pineapple|mango) juice|jam\\b|jelly|chips|peanut butter|almond butter|coconut milk|soy sauce|fish sauce|oyster sauce|hot sauce|tomato paste|tomato sauce|chili oil|garlic powder|onion powder|chickpea|baking'],
  ['Dairy and eggs', 'egg|milk|butter|cheese|yogurt|cream|parmesan|mozzarella|feta|ghee'],
  ['Meat and fish', 'squid|scallops?\\b|crab|lobster|octopus|chicken|beef|pork|steak|turkey|bacon|sausage|lamb|mince|salmon|cod\\b|tuna|shrimp|prawn|fish|ham\\b'],
  ['Bakery', 'bread|bun|bagel|tortilla|pita|baguette|naan'],
  ['Pantry', 'flour|sugar|rice|pasta|noodle|spaghetti|oat|bean|lentil|oil|vinegar|sauce|miso|honey|syrup|chocolate|cocoa|vanilla|spice|cumin|paprika|cinnamon|salt|pepper flake|seed|nut|stock|broth|hummus|crumb|yeast|starch|matcha|teas?\\b|crispy|coffee|espresso|cereal|granola|cracker|cookie|candy|mayo|mustard|ketchup|salsa|olives|soda|cola\\b|seltzer|juice|wine\\b|beer|water\\b|popcorn|pretzel'],
  ['Produce', 'lettuce|tomato|cucumber|onion|scallion|garlic|ginger|carrot|cabbage|spinach|kale|potato|avocado|corn|cilantro|parsley|basil|chive|mint|herb|lemon|lime|orange|apple|banana|berr|pepper|jalape|chili|mushroom|broccoli|bok choy|celery|zucchini|eggplant|edamame|tofu|pumpkin|mango|sprout|dill|cauliflower|asparagus|radish|beet|turnip|green bean|grape|peach|nectarine|apricot|plum|pear|pineapple|watermelon|melon|cantaloupe|kiwi|coconut|papaya|squash|leek|shallot|brussels|figs?\\b|arugula|rosemary|thyme|okra|fennel|artichoke|shiitake|pomegranate|cherr|lychee|longan|dragon ?fruit|daikon|napa\\b|lotus|enoki|bamboo shoot|taro\\b|snow pea|bitter gourd|kimchi|choy sum|gai lan|wonton|dumpling|gyoza|lettuce|salad'],
]
const shelfPatterns = shelves.map(([aisle, list]) => [aisle, new RegExp(`\\b(${list})`, 'i')] as const)

export function aisleOf(name: string): string {
  if (householdDrawing(name)) return 'Other'
  if (/\b(?:eggplant|green beans?|(?:bean|mung|soy|soybean) ?sprouts?|bitter melon|lemon ?grass|rice cakes?|tteok)/i.test(name)) return 'Produce'
  return shelfPatterns.find(([, pattern]) => pattern.test(name))?.[0] ?? 'Other'
}

/** The dishes something on the list is for. */
export function dishesWith(item: string, recipes: Recipe[]): string[] {
  const key = keyOf(item)
  return recipes.filter((r) => r.ingredients.some((i) => keyOf(parseAmount(i).name) === key)).map((r) => r.title)
}

/** Another recipe that needs little more than what's already being bought. */
export function goesWell(chosen: Recipe[], all: Recipe[], pantry: string): { recipe: Recipe; extra: string[] } | null {
  if (!chosen.length) return null
  const bought = [...pantryItems(pantry), ...chosen.flatMap((r) => r.ingredients).map((i) => words(parseAmount(i).name)).filter((w) => w.size > 0)]
  return all
    .filter((r) => r.ingredients.length > 0 && !chosen.some((c) => c.id === r.id))
    .map((recipe) => ({ recipe, extra: missing(recipe, '', bought) }))
    .filter(({ recipe, extra }) => extra.length <= 2 && extra.length < recipe.ingredients.length)
    .sort((a, b) => a.extra.length - b.extra.length)[0] ?? null
}
