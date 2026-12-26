import { mealsOn, findRecipe, type Book } from './book'
import type { Recipe } from './recipe'
import { parseAmount } from './shopping'

/** The food groups on the sprig in the diary. */
export const groups = ['veggies', 'fruit', 'grains', 'protein', 'dairy'] as const
export type Group = typeof groups[number]

/**
 * Which group a food belongs to and what to call it, or - for the oils, sauces, sweets and flavorings that aren't in
 * a group. Then grams in a cup, in one piece, and in one person's portion. Checked in order, so "peanut butter" comes before "butter".
 */
const table = `
(mixed |frozen |stir.?fry )?(vegetable|veggie|veg)s?\\b|veggies mixed veggies|150 80 80
(mixed |frozen )?fruits?\\b|fruit mixed fruit|150 120 120
peanut butter|protein peanut butter|256 32 32
(almond|cashew|nut) butter|protein nut butter|256 32 32
(coconut) milk|-|240 400 80
(almond|oat|soy) milk|-|240 240 200
butter ?milk|dairy buttermilk|240 240 120
stick.*butter|-|227 113 10
condensed milk|-|306 397 40
cream cheese|-|232 30 30
cottage cheese|dairy cottage cheese|225 113 113
sour cream|-|230 30 30
ice cream|-|132 66 100
(heavy|whipping|double) cream|-|238 238 30
greek yogh?urt|dairy yogurt|245 170 170
yogh?urt|dairy yogurt|245 170 170
soy sauce|-|255 15 15
fish sauce|-|288 15 10
(oyster|hoisin|teriyaki|bbq|barbecue) sauce|-|280 18 18
(hot|sriracha|chili|tabasco) sauce|-|260 5 5
(tomato|pasta|marinara) sauce|veggies tomatoes|245 245 125
tomato paste|-|262 16 16
gochujang|-|290 18 18
miso|-|275 17 17
curry paste|-|250 15 15
pesto|-|230 15 20
hummus|protein hummus|246 30 40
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
(flour|corn) tortilla|grains tortillas|100 45 90
corn ?starch|-|128 8 8
(almond) (flour|meal)|-|96 30 30
flour|grains flour|125 30 30
cooked (white |brown |jasmine |basmati )?rice|grains rice|160 160 160
rice noodles?|grains noodles|100 60 60
(cauliflower) rice|veggies cauliflower|110 110 110
rice vinegar|-|240 15 10
rice|grains rice|185 65 65
quinoa|grains quinoa|170 50 50
(rolled |steel.cut |quick )?oat(s|meal)?\\b|grains oats|90 45 45
couscous|grains couscous|173 60 60
(noodle|ramen|udon|soba)s?|grains noodles|60 75 75
pasta|spaghetti|penne|macaroni|linguine|fettuccine|grains pasta|100 85 85
(bread|pan) ?crumbs?|panko|grains breadcrumbs|60 15 15
granola|grains granola|110 50 50
cereal|grains cereal|35 35 35
bagel|grains bagels|100 100 100
(bread|toast|sourdough|baguette)|grains bread|45 32 64
(pita|naan|bun|roll|wrap|tortilla)s?\\b|grains bread|60 65 65
cracker|grains crackers|60 4 30
egg whites?|protein eggs|243 33 99
egg yolks?|protein eggs|243 17 17
egg ?plant|aubergine|veggies eggplant|82 450 150
eggs?\\b|protein eggs|243 50 100
parmesan|dairy cheese|100 10 10
mozzarella|dairy cheese|112 28 30
feta|dairy cheese|150 28 30
cheese|dairy cheese|113 28 30
whipped cream|-|60 15 15
\\bcream\\b|-|238 238 30
milk|dairy milk|244 244 200
ghee|-|205 13 10
butter|-|227 14 10
(chicken|turkey) (stock|broth)|(stock|broth|bouillon)|-|240 240 240
chicken (thigh|leg|wing|drumstick)s?|protein chicken|140 110 130
chicken|protein chicken|140 175 130
turkey|protein turkey|140 130 130
(lean )?ground beef|beef mince|protein beef|225 113 113
(beef|steak)|protein beef|140 200 130
bacon|protein bacon|100 28 28
(sausage|chorizo)|protein sausage|140 75 75
ham\\b|protein ham|140 28 60
(pork|mince)|protein pork|140 150 130
lamb|protein lamb|140 150 130
salmon|protein salmon|140 150 130
tuna|protein tuna|150 120 100
(shrimp|prawn)s?|protein shrimp|145 12 100
(cod|tilapia|halibut|haddock|white fish|fish)|protein white fish|140 140 130
silken tofu|protein tofu|250 340 170
(firm )?tofu|protein tofu|250 390 130
tempeh|protein tempeh|166 227 100
edamame|protein edamame|155 75 75
(chickpea|garbanzo)s?|protein chickpeas|164 250 120
(green|string|french) beans?|veggies green beans|110 5 80
bean ?sprouts?|veggies bean sprouts|104 100 60
(red|green|brown|dried|dry) lentils?|protein lentils|192 60 60
lentils?|protein lentils|198 250 120
beans?\\b|protein beans|172 250 120
(sweet) potato(es)?|veggies sweet potatoes|133 130 150
potato(es)?|veggies potatoes|150 173 173
(sweet)? ?corn\\b|veggies corn|145 100 80
peas?\\b|veggies peas|145 80 80
avocados?|veggies avocado|150 150 75
(cherry|grape) tomato(es)?|veggies tomatoes|149 17 85
sun.?dried tomato(es)?|veggies tomatoes|110 3 15
tomato(es)?|veggies tomatoes|180 123 100
(spring|green) onions?|scallions?|-|100 15 15
(shallot|onion)s?|veggies onions|160 110 50
garlic|-|136 4 4
ginger|-|96 11 5
carrots?|veggies carrots|128 61 60
(red |green |napa |white )?cabbage|veggies cabbage|89 900 70
kimchi|veggies kimchi|150 50 50
(lettuce|greens|arugula|rocket|romaine)|veggies leafy greens|40 360 60
spinach|veggies spinach|30 280 60
kale|veggies kale|21 130 60
bok choy|pak choi|veggies bok choy|70 150 100
broccoli|veggies broccoli|91 350 90
cauliflower|veggies cauliflower|107 600 100
cucumbers?|veggies cucumbers|104 300 100
(zucchini|courgette)s?|veggies zucchini|124 196 100
celery|veggies celery|101 40 50
asparagus|veggies asparagus|101 40 50
radish(es)?|veggies radishes|101 40 50
mushrooms?|veggies mushrooms|70 18 70
(jalape.os?|(green |red |thai )?chill?i(es)?|chil(e|i) peppers?)|-|90 14 10
(bell|red|green|yellow|sweet) peppers?|capsicum|veggies peppers|149 119 80
(pumpkin|squash)|veggies squash|245 425 150
(lemon|lime|orange) (juice|zest)|-|244 45 15
(lemon|lime)s?|-|212 60 15
bananas?|fruit bananas|150 118 118
apples?|fruit apples|125 182 182
(orange|mandarin)s?|fruit oranges|165 140 140
peach(es)?|fruit peaches|165 140 140
pears?|fruit pears|165 140 140
plums?|fruit plums|165 140 140
kiwis?|fruit kiwis|165 140 140
(strawberr|blueberr|raspberr|blackberr|berr)(y|ies)|fruit berries|148 5 75
mango(e?s)?|fruit mangoes|160 200 120
pineapples?|fruit pineapple|160 200 120
grapes?|fruit grapes|160 200 120
(water)?melons?|fruit melon|160 200 120
cherr(y|ies)|fruit cherries|160 200 120
(date|raisin|cranberr|dried)(s|y|ies)?|fruit dried fruit|150 16 30
olives?|veggies olives|135 4 20
(chia|flax|hemp)( ?seeds?)?|protein seeds|168 12 15
(sesame|sunflower|pumpkin) seeds?|protein seeds|140 9 9
(almond|walnut|cashew|pecan|peanut|pistachio|hazelnut|nut)s?|protein nuts|130 28 28
coconut|-|85 15 15
protein powder|protein protein powder|100 30 30
sauce|-|250 15 15
`.trim().split('\n').map((line) => {
  // The last two columns are the group with its name, and the grams. Everything before them is how recipes write it.
  const parts = line.split('|'), [cup, piece, portion] = parts.pop()!.split(' ').map(Number), [group, ...name] = parts.pop()!.split(' ')
  return { is: new RegExp(`(?:\\b|^)(?:${parts.join('|')})`, 'i'), food: group === '-' ? null : { group: group as Group, name: name.join(' ') }, cup, piece, portion }
})

/** Things that are used by the pinch and add next to nothing. */
const pinch = /\b(salt|pepper(corn)?s?$|water|ice|cinnamon|cumin|paprika|turmeric|oregano|thyme|rosemary|basil|parsley|cilantro|coriander|dill|mint|chives?|herbs?|spices?|seasoning|nutmeg|cardamom|cloves?$|bay lea|flakes?|yeast|stevia|msg|saffron|sage|lemongrass|garam masala|tea)\b/i
const grams: Record<string, number> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 }
const cups: Record<string, number> = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48, ml: 1 / 240, l: 1000 / 240 }

export interface Food { group: Group; name: string }

/** The food in one line of a recipe. Null if it isn't in a group or there's too little of it to matter, undefined if the food isn't known. */
export function foodIn(text: string, servings = 1): Food | null | undefined {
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
  return amount / servings >= food.portion / 4 ? food.food : null
}

export interface Summary {
  /** Meals whose ingredients are known. */
  meals: number
  /** What percent of everything eaten each group makes up. Together they're 100, or all 0 if nothing is in a group. */
  share: Record<Group, number>
  /** The foods behind each group with how many meals had them, most first. */
  foods: Record<Group, { name: string; meals: number }[]>
  /** Dishes without a recipe or without ingredients to go by. */
  notCounted: string[]
  unknown: string[]
}

/** Counts the food groups in the meals logged on these days. */
export function summarize(book: Book, days: string[]): Summary {
  const sum: Summary = {
    meals: 0, share: { veggies: 0, fruit: 0, grains: 0, protein: 0, dairy: 0 },
    foods: { veggies: [], fruit: [], grains: [], protein: [], dairy: [] }, notCounted: [], unknown: [],
  }
  for (const meal of days.flatMap((day) => mealsOn(book, day))) {
    const recipe: Recipe | undefined = findRecipe(book, meal.recipeId)
    const found = (recipe?.ingredients ?? []).map((text) => ({ text, food: foodIn(text, recipe!.makes || 1) }))
    if (!found.some((f) => f.food !== undefined)) { sum.notCounted.push(meal.title); continue }
    sum.meals++
    for (const g of groups) {
      // Two kinds of tofu in one dish are still one meal with tofu.
      const names = new Set(found.flatMap((f) => (f.food?.group === g ? f.food.name : [])))
      for (const name of names) {
        const known = sum.foods[g].find((f) => f.name === name)
        if (known) known.meals++
        else sum.foods[g].push({ name, meals: 1 })
      }
    }
    sum.unknown.push(...found.filter((f) => f.food === undefined).map((f) => parseAmount(f.text).name))
  }
  for (const g of groups) sum.foods[g].sort((a, b) => b.meals - a.meals || a.name.localeCompare(b.name))
  // Every food in a meal is one helping, since most recipes don't say how much. The pie behind a leaf counts the same way.
  const shares = percents(groups.map((g) => sum.foods[g].reduce((n, f) => n + f.meals, 0)))
  groups.forEach((g, i) => { sum.share[g] = shares[i] })
  return { ...sum, notCounted: [...new Set(sum.notCounted)], unknown: [...new Set(sum.unknown)] }
}

/** Whole percents that always add up to 100. What rounding down leaves over goes to whoever lost the most. */
function percents(counts: number[]): number[] {
  const all = counts.reduce((sum, n) => sum + n, 0)
  if (!all) return counts.map(() => 0)
  const exact = counts.map((n) => n / all * 100), whole = exact.map(Math.floor)
  const left = 100 - whole.reduce((sum, n) => sum + n, 0)
  const lost = (i: number) => exact[i] - whole[i]
  for (const i of [...counts.keys()].sort((a, b) => lost(b) - lost(a)).slice(0, left)) whole[i]++
  return whole
}

/** `of` lists the foods in a slice that holds more than one. */
export interface Slice { name: string; of?: string[]; part: number; percent: number }

/** The foods as slices of one pie: the biggest few, then the rest together. */
export function slices(foods: { name: string; meals: number }[], most = 5): Slice[] {
  const rest = foods.length > most ? foods.slice(most - 1) : []
  const shown: { name: string; meals: number; of?: string[] }[] = rest.length
    ? [...foods.slice(0, most - 1), { name: 'everything else', of: rest.map((f) => f.name), meals: rest.reduce((sum, f) => sum + f.meals, 0) }] : foods
  const all = shown.reduce((sum, f) => sum + f.meals, 0)
  const percent = percents(shown.map((f) => f.meals))
  return shown.map(({ meals, ...food }, i) => ({ ...food, part: meals / all, percent: percent[i] }))
}
