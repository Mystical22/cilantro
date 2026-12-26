import { mealsOn, findRecipe, type Book } from './book'
import type { Recipe } from './recipe'
import { parseAmount } from './shopping'

/** Rough numbers for what's been eaten. Good for spotting a week without vegetables, not for medical use. */
export interface Nutrition { calories: number; protein: number; carbs: number; fat: number; fiber: number }
export const nutrients = ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const

/**
 * Typical values per 100 g, as calories, protein, carbs, fat, fiber. Then grams in a cup, in one piece, and in one
 * person's portion, for recipes that don't say. Checked in order, so "peanut butter" comes before "butter".
 */
const table = `
peanut butter|588 25 20 50 6|256 32 32
(almond|cashew|nut) butter|614 21 19 56 10|256 32 32
(coconut) milk|200 2 3 21 0|240 400 80
(almond|oat|soy) milk|40 1.5 4 1.8 0.5|240 240 200
butter ?milk|40 3.3 4.8 0.9 0|240 240 120
stick.*butter|717 1 0 81 0|227 113 10
condensed milk|321 8 54 9 0|306 397 40
cream cheese|342 6 4 34 0|232 30 30
cottage cheese|98 11 3.4 4.3 0|225 113 113
sour cream|198 2.4 4.6 19 0|230 30 30
ice cream|207 3.5 24 11 0.7|132 66 100
(heavy|whipping|double) cream|340 2.8 2.7 36 0|238 238 30
greek yogh?urt|73 10 3.9 2 0|245 170 170
yogh?urt|61 3.5 4.7 3.3 0|245 170 170
soy sauce|53 8 5 0.6 0.8|255 15 15
fish sauce|35 5 3.6 0 0|288 15 10
(oyster|hoisin|teriyaki|bbq|barbecue) sauce|150 2 33 1 1|280 18 18
(hot|sriracha|chili|tabasco) sauce|60 1 12 1 1|260 5 5
(tomato|pasta|marinara) sauce|45 1.5 8 1 1.8|245 245 125
tomato paste|82 4.3 19 0.5 4|262 16 16
gochujang|200 5 43 2 3|290 18 18
miso|198 12 26 6 5|275 17 17
curry paste|120 2 15 6 4|250 15 15
pesto|480 5 6 48 2|230 15 20
hummus|166 8 14 10 6|246 30 40
mayo|680 1 1 75 0|220 14 14
ketchup|101 1 27 0 0.3|240 17 17
mustard|60 4 5 3 4|250 5 5
tahini|595 17 21 54 9|240 15 15
(chili|chilli) (oil|crisp|crunch)|800 2 6 86 1|218 10 10
\\boils?\\b|884 0 0 100 0|218 14 10
vinegar|20 0 0.6 0 0|240 15 10
(garlic|onion|chili|curry|baking|cocoa) powder|300 12 55 6 25|120 3 1
cocoa|228 20 58 14 33|86 5 5
baking (soda|powder)|50 0 25 0 0|220 4 1
vanilla|288 0 13 0 0|208 4 2
(maple )?syrup|260 0 67 0 0|315 20 20
honey|304 0.3 82 0 0.2|340 21 15
brown sugar|380 0 98 0 0|213 12 10
sugar|387 0 100 0 0|200 12 8
(dark|semi-?sweet|bittersweet) chocolate|580 7 48 40 9|170 30 30
chocolate|520 6 60 30 5|170 30 30
matcha|324 30 39 5 38|100 2 2
(flour|corn) tortilla|300 8 50 7 3|100 45 90
corn ?starch|381 0.3 91 0 0.9|128 8 8
(almond) (flour|meal)|600 21 20 53 11|96 30 30
flour|364 10 76 1 2.7|125 30 30
cooked (white |brown |jasmine |basmati )?rice|130 2.7 28 0.3 0.4|160 160 160
rice noodles?|364 6 80 0.6 1.6|100 60 60
(cauliflower) rice|25 2 5 0.3 2|110 110 110
rice vinegar|18 0 0 0 0|240 15 10
rice|365 7 80 0.7 1.3|185 65 65
quinoa|368 14 64 6 7|170 50 50
(rolled |steel.cut |quick )?oat(s|meal)?\\b|380 13 67 7 10|90 45 45
couscous|376 13 77 0.6 5|173 60 60
(noodle|ramen|udon|soba)s?|370 12 72 3 3|60 75 75
pasta|spaghetti|penne|macaroni|linguine|fettuccine|371 13 75 1.5 3.2|100 85 85
(bread|pan) ?crumbs?|panko|395 13 72 5 4.5|60 15 15
granola|470 10 64 20 7|110 50 50
cereal|375 7 84 2 6|35 35 35
bagel|257 10 50 1.6 2|100 100 100
(bread|toast|sourdough|baguette)|265 9 49 3.2 2.7|45 32 64
(pita|naan|bun|roll|wrap|tortilla)s?\\b|285 9 50 5 2.5|60 65 65
cracker|480 8 65 20 3|60 4 30
egg whites?|52 11 0.7 0.2 0|243 33 99
egg yolks?|322 16 3.6 27 0|243 17 17
egg ?plant|aubergine|25 1 6 0.2 3|82 450 150
eggs?\\b|143 12.6 0.7 9.5 0|243 50 100
parmesan|420 36 4 28 0|100 10 10
mozzarella|280 22 2.2 20 0|112 28 30
feta|265 14 4 21 0|150 28 30
cheese|400 24 2 33 0|113 28 30
whipped cream|257 3 12 22 0|60 15 15
\\bcream\\b|340 2.8 2.7 36 0|238 238 30
milk|56 3.3 4.8 2.5 0|244 244 200
ghee|876 0 0 99 0|205 13 10
butter|717 1 0 81 0|227 14 10
(chicken|turkey) (stock|broth)|(stock|broth|bouillon)|6 0.5 0.5 0.2 0|240 240 240
chicken (thigh|leg|wing|drumstick)s?|177 20 0 11 0|140 110 130
chicken|120 22.5 0 2.6 0|140 175 130
turkey|150 20 0 8 0|140 130 130
(lean )?ground beef|beef mince|230 18.5 0 17 0|225 113 113
(beef|steak)|200 20 0 13 0|140 200 130
bacon|417 13 1 40 0|100 28 28
(sausage|chorizo)|300 14 2 26 0|140 75 75
ham\\b|145 21 1.5 6 0|140 28 60
(pork|mince)|230 18 0 17 0|140 150 130
lamb|260 17 0 21 0|140 150 130
salmon|206 20.5 0 13 0|140 150 130
tuna|116 25 0 1 0|150 120 100
(shrimp|prawn)s?|85 20 0 0.5 0|145 12 100
(cod|tilapia|halibut|haddock|white fish|fish)|85 18 0 1 0|140 140 130
silken tofu|55 5 2.4 2.7 0.1|250 340 170
(firm )?tofu|130 14 3 8 1.5|250 390 130
tempeh|192 20 8 11 0|166 227 100
edamame|121 12 9 5 5|155 75 75
(chickpea|garbanzo)s?|164 9 27 2.6 7.6|164 250 120
(green|string|french) beans?|31 1.8 7 0.2 2.7|110 5 80
bean ?sprouts?|30 3 6 0.2 1.8|104 100 60
(red|green|brown|dried|dry) lentils?|353 25 63 1 11|192 60 60
lentils?|116 9 20 0.4 8|198 250 120
beans?\\b|127 8.5 23 0.5 7|172 250 120
(sweet) potato(es)?|86 1.6 20 0.1 3|133 130 150
potato(es)?|77 2 17.5 0.1 2.1|150 173 173
(sweet)? ?corn\\b|86 3.3 19 1.4 2|145 100 80
peas?\\b|81 5.4 14.5 0.4 5.7|145 80 80
avocados?|160 2 8.5 14.7 6.7|150 150 75
(cherry|grape) tomato(es)?|18 0.9 3.9 0.2 1.2|149 17 85
sun.?dried tomato(es)?|213 5 23 14 6|110 3 15
tomato(es)?|18 0.9 3.9 0.2 1.2|180 123 100
(spring|green) onions?|scallions?|32 1.8 7.3 0.2 2.6|100 15 15
(shallot|onion)s?|40 1.1 9.3 0.1 1.7|160 110 50
garlic|149 6.4 33 0.5 2.1|136 4 4
ginger|80 1.8 18 0.8 2|96 11 5
carrots?|41 0.9 9.6 0.2 2.8|128 61 60
(red |green |napa |white )?cabbage|25 1.3 5.8 0.1 2.5|89 900 70
kimchi|15 1.1 2.4 0.5 1.6|150 50 50
(lettuce|greens|arugula|rocket|romaine)|15 1.4 2.9 0.2 1.3|40 360 60
spinach|23 2.9 3.6 0.4 2.2|30 280 60
kale|35 2.9 4.4 1.5 4.1|21 130 60
bok choy|pak choi|13 1.5 2.2 0.2 1|70 150 100
broccoli|34 2.8 6.6 0.4 2.6|91 350 90
cauliflower|25 1.9 5 0.3 2|107 600 100
cucumbers?|15 0.7 3.6 0.1 0.5|104 300 100
(zucchini|courgette)s?|17 1.2 3.1 0.3 1|124 196 100
(celery|asparagus|radish(es)?)|16 1 3 0.2 1.7|101 40 50
mushrooms?|22 3.1 3.3 0.3 1|70 18 70
(jalape.os?|(green |red |thai )?chill?i(es)?|chil(e|i) peppers?)|29 0.9 6.5 0.4 2.8|90 14 10
(bell|red|green|yellow|sweet) peppers?|capsicum|28 1 6.5 0.3 2|149 119 80
(pumpkin|squash)|34 1.2 8 0.2 2|245 425 150
(lemon|lime|orange) (juice|zest)|30 0.4 9 0.2 0.4|244 45 15
(lemon|lime)s?|29 1 9 0.3 2.8|212 60 15
bananas?|89 1.1 23 0.3 2.6|150 118 118
apples?|52 0.3 14 0.2 2.4|125 182 182
(orange|peach|pear|mandarin|plum|kiwi)s?|50 0.9 12 0.2 2.5|165 140 140
(strawberr|blueberr|raspberr|blackberr|berr)(y|ies)|50 0.8 12 0.3 3.5|148 5 75
(mango|pineapple|grape|melon|watermelon|cherr(y|ies))s?|60 0.7 15 0.3 1.5|160 200 120
(date|raisin|cranberr|dried)(s|y|ies)?|300 2.5 78 0.4 7|150 16 30
olives?|130 1 5 13 3|135 4 20
(chia|flax|hemp)( ?seeds?)?|500 18 38 32 30|168 12 15
(sesame|sunflower|pumpkin) seeds?|580 20 21 50 10|140 9 9
(almond|walnut|cashew|pecan|peanut|pistachio|hazelnut|nut)s?|610 18 22 54 8|130 28 28
coconut|600 6 24 60 14|85 15 15
protein powder|380 78 8 5 1|100 30 30
sauce|80 2 14 2 1|250 15 15
`.trim().split('\n').map((line) => {
  // The last two columns are numbers. Everything before them is what the food is called.
  const parts = line.split('|'), [cup, piece, portion] = parts.pop()!.split(' ').map(Number), [calories, protein, carbs, fat, fiber] = parts.pop()!.split(' ').map(Number)
  return { is: new RegExp(`(?:\\b|^)(?:${parts.join('|')})`, 'i'), per100: { calories, protein, carbs, fat, fiber }, cup, piece, portion }
})

/** Things that are used by the pinch and add next to nothing. */
const pinch = /\b(salt|pepper(corn)?s?$|water|ice|cinnamon|cumin|paprika|turmeric|oregano|thyme|rosemary|basil|parsley|cilantro|coriander|dill|mint|chives?|herbs?|spices?|seasoning|nutmeg|cardamom|cloves?$|bay lea|flakes?|yeast|stevia|msg|saffron|sage|lemongrass|garam masala|tea)\b/i
/** Something ground or by the spoon is pepper, not a bell pepper. */
const grams: Record<string, number> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 }
const cups: Record<string, number> = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, ml: 1 / 240, l: 1000 / 240 }

const zero = (): Nutrition => ({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
const add = (a: Nutrition, b: Nutrition, by = 1) => Object.fromEntries(nutrients.map((n) => [n, a[n] + b[n] * by])) as unknown as Nutrition

/** What's in one line of a recipe, and whether it said how much. Null if the food isn't known. */
export function inIngredient(text: string, servings = 1): { has: Nutrition; isExact: boolean } | null {
  // "scallion/cilantro" and "tuna or chicken": the first will do. "2-3 eggs" is 2.
  const line = text.replace(/^[\s•~*-]+/, '').replace(/^(\d+)\s*(?:-|–|to)\s*\d+(?=\s)/, '$1').replace(/(\p{L})\/\p{L}.*$/u, '$1').replace(/ or .*$/i, '')
  let { number, unit, name } = parseAmount(line)
  // "1/2 cup oats (45 g)" already says the weight. "oats 45 g" has it at the end.
  const weight = line.match(/\((?:about |approx\.? |~)?(\d+(?:\.\d+)?)\s*(g|kg|oz|lb)\b/i) ?? line.match(/\s(\d+(?:\.\d+)?)\s*(g|kg|oz|lb|ml)\.?$/i)
  const food = table.find((f) => f.is.test(name))
  if (!food) return !name || pinch.test(name) ? { has: zero(), isExact: true } : null
  if (/\b(black|white|ground|cayenne) pepper\b/i.test(name)) return { has: zero(), isExact: true }
  let amount = food.portion * servings
  if (weight) amount = Number(weight[1]) * (grams[weight[2].toLowerCase()] ?? food.cup / 240) * (['can', 'pack'].includes(unit) ? number ?? 1 : 1)
  else if (number !== null) {
    amount = unit in grams ? number * grams[unit] : unit in cups ? number * cups[unit] * food.cup : unit === 'slice' ? number * Math.min(food.piece, 30) : number * food.piece
  }
  return { has: add(zero(), food.per100, amount / 100), isExact: number !== null || weight !== null }
}

export type InDish =
  | { kind: 'known'; serving: Nutrition; isRough: boolean; unknown: string[] }
  | { kind: 'noServings' } | { kind: 'noIngredients' }

/** One serving of a recipe. */
export function inDish(recipe: Recipe): InDish {
  const hasAmounts = recipe.ingredients.some((i) => parseAmount(i).number !== null || /\d+\s*(g|kg|oz|lb|ml)\b/i.test(i))
  // A list without any amounts is read as what goes on one plate.
  if (hasAmounts && !recipe.makes) return { kind: 'noServings' }
  const servings = hasAmounts ? recipe.makes! : 1
  const found = recipe.ingredients.map((text) => ({ text, in: inIngredient(text, servings) }))
  const known = found.flatMap((f) => f.in ?? [])
  if (!known.some((k) => k.has.calories > 0)) return { kind: 'noIngredients' }
  return {
    kind: 'known',
    serving: known.reduce((sum, k) => add(sum, k.has, 1 / servings), zero()),
    isRough: known.some((k) => !k.isExact),
    unknown: found.filter((f) => !f.in).map((f) => parseAmount(f.text).name),
  }
}

export interface Summary {
  total: Nutrition
  /** Days with at least one meal that could be counted. */
  days: number
  counted: number
  isRough: boolean
  noServings: Recipe[]
  /** Dishes without a recipe or without ingredients to go by. */
  notCounted: string[]
  unknown: string[]
}

/** Adds up the meals logged on these days, one serving each. */
export function summarize(book: Book, days: string[]): Summary {
  const sum: Summary = { total: zero(), days: 0, counted: 0, isRough: false, noServings: [], notCounted: [], unknown: [] }
  for (const day of days) {
    const before = sum.counted
    for (const meal of mealsOn(book, day)) {
      const recipe = findRecipe(book, meal.recipeId)
      const dish: InDish = recipe ? inDish(recipe) : { kind: 'noIngredients' }
      if (dish.kind === 'known') {
        sum.total = add(sum.total, dish.serving)
        sum.counted++
        sum.isRough ||= dish.isRough
        sum.unknown.push(...dish.unknown)
      } else if (dish.kind === 'noServings') sum.noServings.push(recipe!)
      else sum.notCounted.push(meal.title)
    }
    if (sum.counted > before) sum.days++
  }
  return { ...sum, noServings: [...new Set(sum.noServings)], notCounted: [...new Set(sum.notCounted)], unknown: [...new Set(sum.unknown)] }
}

export interface Share { name: 'protein' | 'carbs' | 'fat' | 'fiber'; part: number; percent: number }

/** Where the energy came from, as parts of one whole. Fiber is counted apart from the other carbs. */
export function shares({ protein, carbs, fat, fiber }: Nutrition): Share[] {
  const energy = [['protein', protein * 4], ['carbs', Math.max(0, carbs - fiber) * 4], ['fat', fat * 9], ['fiber', fiber * 2]] as const
  const all = energy.reduce((sum, [, e]) => sum + e, 0)
  if (all <= 0) return []
  const found = energy.map(([name, e]) => ({ name, part: e / all, percent: Math.floor(e / all * 100) }))
  // Rounding leaves a few percent over: they go to whoever lost the most, so it always adds up to 100.
  const left = 100 - found.reduce((sum, f) => sum + f.percent, 0)
  const lost = (f: Share) => f.part * 100 - f.percent
  for (const f of [...found].sort((a, b) => lost(b) - lost(a)).slice(0, left)) f.percent++
  return found
}
