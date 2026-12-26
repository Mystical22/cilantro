import { mealsOn, findRecipe, type Book } from './book'
import type { Recipe } from './recipe'
import { parseAmount } from './shopping'

/** The food groups on the sprig in the diary. */
export const groups = ['veggies', 'fruit', 'grains', 'protein', 'dairy'] as const
export type Group = typeof groups[number]

/**
 * Which group a food belongs to, or - for the oils, sauces, sweets and flavorings that aren't in one. Then grams in a
 * cup, in one piece, and in one person's portion. Checked in order, so "peanut butter" comes before "butter".
 */
const table = `
(mixed |frozen |stir.?fry )?(vegetable|veggie|veg)s?\\b|veggies|150 80 80
(mixed |frozen )?fruits?\\b|fruit|150 120 120
peanut butter|protein|256 32 32
(almond|cashew|nut) butter|protein|256 32 32
(coconut) milk|-|240 400 80
(almond|oat|soy) milk|-|240 240 200
butter ?milk|dairy|240 240 120
stick.*butter|-|227 113 10
condensed milk|-|306 397 40
cream cheese|-|232 30 30
cottage cheese|dairy|225 113 113
sour cream|-|230 30 30
ice cream|-|132 66 100
(heavy|whipping|double) cream|-|238 238 30
greek yogh?urt|dairy|245 170 170
yogh?urt|dairy|245 170 170
soy sauce|-|255 15 15
fish sauce|-|288 15 10
(oyster|hoisin|teriyaki|bbq|barbecue) sauce|-|280 18 18
(hot|sriracha|chili|tabasco) sauce|-|260 5 5
(tomato|pasta|marinara) sauce|veggies|245 245 125
tomato paste|-|262 16 16
gochujang|-|290 18 18
miso|-|275 17 17
curry paste|-|250 15 15
pesto|-|230 15 20
hummus|protein|246 30 40
mayo|-|220 14 14
ketchup|-|240 17 17
mustard|-|250 5 5
tahini|-|240 15 15
(chili|chilli) (oil|crisp|crunch)|-|218 10 10
\\boils?\\b|-|218 14 10
vinegar|-|240 15 10
(garlic|onion|chili|curry|baking|cocoa) powder|-|120 3 1
cocoa|-|86 5 5
baking (soda|powder)|-|220 4 1
vanilla|-|208 4 2
(maple )?syrup|-|315 20 20
honey|-|340 21 15
brown sugar|-|213 12 10
sugar|-|200 12 8
(dark|semi-?sweet|bittersweet) chocolate|-|170 30 30
chocolate|-|170 30 30
matcha|-|100 2 2
(flour|corn) tortilla|grains|100 45 90
corn ?starch|-|128 8 8
(almond) (flour|meal)|-|96 30 30
flour|grains|125 30 30
cooked (white |brown |jasmine |basmati )?rice|grains|160 160 160
rice noodles?|grains|100 60 60
(cauliflower) rice|veggies|110 110 110
rice vinegar|-|240 15 10
rice|grains|185 65 65
quinoa|grains|170 50 50
(rolled |steel.cut |quick )?oat(s|meal)?\\b|grains|90 45 45
couscous|grains|173 60 60
(noodle|ramen|udon|soba)s?|grains|60 75 75
pasta|spaghetti|penne|macaroni|linguine|fettuccine|grains|100 85 85
(bread|pan) ?crumbs?|panko|grains|60 15 15
granola|grains|110 50 50
cereal|grains|35 35 35
bagel|grains|100 100 100
(bread|toast|sourdough|baguette)|grains|45 32 64
(pita|naan|bun|roll|wrap|tortilla)s?\\b|grains|60 65 65
cracker|grains|60 4 30
egg whites?|protein|243 33 99
egg yolks?|protein|243 17 17
egg ?plant|aubergine|veggies|82 450 150
eggs?\\b|protein|243 50 100
parmesan|dairy|100 10 10
mozzarella|dairy|112 28 30
feta|dairy|150 28 30
cheese|dairy|113 28 30
whipped cream|-|60 15 15
\\bcream\\b|-|238 238 30
milk|dairy|244 244 200
ghee|-|205 13 10
butter|-|227 14 10
(chicken|turkey) (stock|broth)|(stock|broth|bouillon)|-|240 240 240
chicken (thigh|leg|wing|drumstick)s?|protein|140 110 130
chicken|protein|140 175 130
turkey|protein|140 130 130
(lean )?ground beef|beef mince|protein|225 113 113
(beef|steak)|protein|140 200 130
bacon|protein|100 28 28
(sausage|chorizo)|protein|140 75 75
ham\\b|protein|140 28 60
(pork|mince)|protein|140 150 130
lamb|protein|140 150 130
salmon|protein|140 150 130
tuna|protein|150 120 100
(shrimp|prawn)s?|protein|145 12 100
(cod|tilapia|halibut|haddock|white fish|fish)|protein|140 140 130
silken tofu|protein|250 340 170
(firm )?tofu|protein|250 390 130
tempeh|protein|166 227 100
edamame|protein|155 75 75
(chickpea|garbanzo)s?|protein|164 250 120
(green|string|french) beans?|veggies|110 5 80
bean ?sprouts?|veggies|104 100 60
(red|green|brown|dried|dry) lentils?|protein|192 60 60
lentils?|protein|198 250 120
beans?\\b|protein|172 250 120
(sweet) potato(es)?|veggies|133 130 150
potato(es)?|veggies|150 173 173
(sweet)? ?corn\\b|veggies|145 100 80
peas?\\b|veggies|145 80 80
avocados?|veggies|150 150 75
(cherry|grape) tomato(es)?|veggies|149 17 85
sun.?dried tomato(es)?|veggies|110 3 15
tomato(es)?|veggies|180 123 100
(spring|green) onions?|scallions?|-|100 15 15
(shallot|onion)s?|veggies|160 110 50
garlic|-|136 4 4
ginger|-|96 11 5
carrots?|veggies|128 61 60
(red |green |napa |white )?cabbage|veggies|89 900 70
kimchi|veggies|150 50 50
(lettuce|greens|arugula|rocket|romaine)|veggies|40 360 60
spinach|veggies|30 280 60
kale|veggies|21 130 60
bok choy|pak choi|veggies|70 150 100
broccoli|veggies|91 350 90
cauliflower|veggies|107 600 100
cucumbers?|veggies|104 300 100
(zucchini|courgette)s?|veggies|124 196 100
(celery|asparagus|radish(es)?)|veggies|101 40 50
mushrooms?|veggies|70 18 70
(jalape.os?|(green |red |thai )?chill?i(es)?|chil(e|i) peppers?)|-|90 14 10
(bell|red|green|yellow|sweet) peppers?|capsicum|veggies|149 119 80
(pumpkin|squash)|veggies|245 425 150
(lemon|lime|orange) (juice|zest)|-|244 45 15
(lemon|lime)s?|-|212 60 15
bananas?|fruit|150 118 118
apples?|fruit|125 182 182
(orange|peach|pear|mandarin|plum|kiwi)s?|fruit|165 140 140
(strawberr|blueberr|raspberr|blackberr|berr)(y|ies)|fruit|148 5 75
(mango|pineapple|grape|melon|watermelon|cherr(y|ies))s?|fruit|160 200 120
(date|raisin|cranberr|dried)(s|y|ies)?|fruit|150 16 30
olives?|veggies|135 4 20
(chia|flax|hemp)( ?seeds?)?|protein|168 12 15
(sesame|sunflower|pumpkin) seeds?|protein|140 9 9
(almond|walnut|cashew|pecan|peanut|pistachio|hazelnut|nut)s?|protein|130 28 28
coconut|-|85 15 15
protein powder|protein|100 30 30
sauce|-|250 15 15
`.trim().split('\n').map((line) => {
  // The last two columns are the group and the grams. Everything before them is what the food is called.
  const parts = line.split('|'), [cup, piece, portion] = parts.pop()!.split(' ').map(Number), group = parts.pop()!
  return { is: new RegExp(`(?:\\b|^)(?:${parts.join('|')})`, 'i'), group: groups.find((g) => g === group) ?? null, cup, piece, portion }
})

/** Things that are used by the pinch and add next to nothing. */
const pinch = /\b(salt|pepper(corn)?s?$|water|ice|cinnamon|cumin|paprika|turmeric|oregano|thyme|rosemary|basil|parsley|cilantro|coriander|dill|mint|chives?|herbs?|spices?|seasoning|nutmeg|cardamom|cloves?$|bay lea|flakes?|yeast|stevia|msg|saffron|sage|lemongrass|garam masala|tea)\b/i
const grams: Record<string, number> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 }
const cups: Record<string, number> = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, ml: 1 / 240, l: 1000 / 240 }

/** The food group of one line of a recipe. Null if there's too little of it to matter, undefined if the food isn't known. */
export function groupOf(text: string, servings = 1): Group | null | undefined {
  // "scallion/cilantro" and "tuna or chicken": the first will do. "2-3 eggs" is 2.
  const line = text.replace(/^[\s•~*-]+/, '').replace(/^(\d+)\s*(?:-|–|to)\s*\d+(?=\s)/, '$1').replace(/(\p{L})\/\p{L}.*$/u, '$1').replace(/ or .*$/i, '')
  let { number, unit, name } = parseAmount(line)
  // "1/2 cup oats (45 g)" already says the weight. "oats 45 g" has it at the end.
  const weight = line.match(/\((?:about |approx\.? |~)?(\d+(?:\.\d+)?)\s*(g|kg|oz|lb)\b/i) ?? line.match(/\s(\d+(?:\.\d+)?)\s*(g|kg|oz|lb|ml)\.?$/i)
  const food = table.find((f) => f.is.test(name))
  if (!food) return !name || pinch.test(name) ? null : undefined
  // Something ground is pepper, not a bell pepper.
  if (/\b(black|white|ground|cayenne) pepper\b/i.test(name)) return null
  let amount = food.portion * servings
  if (weight) amount = Number(weight[1]) * (grams[weight[2].toLowerCase()] ?? food.cup / 240) * (['can', 'pack'].includes(unit) ? number ?? 1 : 1)
  else if (number !== null) {
    amount = unit in grams ? number * grams[unit] : unit in cups ? number * cups[unit] * food.cup : unit === 'slice' ? number * Math.min(food.piece, 30) : number * food.piece
  }
  // A spoon of milk in a cake isn't a helping of dairy: it takes a quarter of a usual portion.
  return amount / servings >= food.portion / 4 ? food.group : null
}

export interface Summary {
  /** Meals whose ingredients are known. */
  meals: number
  /** How many of those meals had each group. */
  had: Record<Group, number>
  /** Dishes without a recipe or without ingredients to go by. */
  notCounted: string[]
  unknown: string[]
}

/** Counts the food groups in the meals logged on these days. */
export function summarize(book: Book, days: string[]): Summary {
  const sum: Summary = { meals: 0, had: { veggies: 0, fruit: 0, grains: 0, protein: 0, dairy: 0 }, notCounted: [], unknown: [] }
  for (const meal of days.flatMap((day) => mealsOn(book, day))) {
    const recipe: Recipe | undefined = findRecipe(book, meal.recipeId)
    const found = (recipe?.ingredients ?? []).map((text) => ({ text, group: groupOf(text, recipe!.makes || 1) }))
    if (!found.some((f) => f.group !== undefined)) { sum.notCounted.push(meal.title); continue }
    sum.meals++
    for (const g of groups) if (found.some((f) => f.group === g)) sum.had[g]++
    sum.unknown.push(...found.filter((f) => f.group === undefined).map((f) => parseAmount(f.text).name))
  }
  return { ...sum, notCounted: [...new Set(sum.notCounted)], unknown: [...new Set(sum.unknown)] }
}
