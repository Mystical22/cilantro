import type { Book } from './book'
import { addDays, dateOf, today } from './days'

/** Which drawing goes with which words. Checked in order, so "peanut butter" comes before "butter". */
const ingredients: [string, string][] = [
  ['peanutbutter', 'peanut butter|almond butter|nut butter|tahini'], ['cottagecheese', 'cottage cheese|ricotta|cream cheese'],
  ['soysauce', 'soy sauce|soy|tamari|shoyu'], ['sweetpotato', 'sweet potato|yam'], ['chickpea', 'chickpea|garbanzo|hummus'],
  ['milk', 'coconut milk|oat milk|almond milk|milk|cream'], ['spice', 'garlic powder|onion powder|cumin|paprika|curry|turmeric|spice|seasoning|black pepper|pepper flake|gochugaru|msg|bouillon'],
  ['baking', 'baking|yeast|starch'], ['sauce', 'fish sauce|oyster sauce|hot sauce|tomato sauce|tomato paste|ketchup|sriracha|sauce|miso|gochujang|mirin|sake'],
  ['vinegar', 'vinegar'], ['jalapeno', 'jalape'], ['chili', 'chili oil|chili|chile'], ['oil', 'oil|ghee'], ['chocolate', 'chocolate|cocoa'],
  ['noodles', 'noodle|ramen|udon|spaghetti|vermicelli|soba|crispy'], ['pasta', 'pasta|macaroni|penne|lasagn'],
  ['scallion', 'scallion|green onion|spring onion|chive|leek'], ['redonion', 'onion|shallot'], ['garlic', 'garlic'], ['ginger', 'ginger'],
  ['egg', 'eggs?\\b'], ['tomato', 'tomato'], ['cucumber', 'cucumber|zucchini|pickle'], ['cabbage', 'cabbage|radish|beet|eggplant'],
  ['lettuce', 'lettuce|salad'], ['spinach', 'spinach|kale|greens|bok choy|chard|basil|mint'], ['cilantro', 'cilantro|parsley|coriander|dill|herb'],
  ['carrot', 'carrot'], ['tofu', 'tofu|tempeh'], ['edamame', 'edamame|soybean'], ['peas', 'peas?\\b'], ['avocado', 'avocado|guacamole'],
  ['corn', 'corn'], ['potato', 'potato'], ['pumpkin', 'pumpkin|squash'], ['mushroom', 'mushroom'], ['broccoli', 'broccoli|cauliflower'],
  ['pepper', 'bell pepper|peppers|capsicum'], ['spice', 'pepper'], ['lemon', 'lemon'], ['lime', 'lime'], ['orange', 'orange|mandarin'], ['apple', 'apple|pear'],
  ['banana', 'banana'], ['berry', 'berr|cherr|cranberr'], ['cheese', 'cheese|parmesan|mozzarella|feta|cheddar'], ['butter', 'butter|margarine'],
  ['yogurt', 'yogurt|yoghurt|skyr'], ['oats', 'oat|granola'], ['flour', 'flour'], ['sugar', 'sugar|sweetener'], ['syrup', 'syrup|molasses'], ['honey', 'honey|agave'],
  ['vanilla', 'vanilla'], ['cinnamon', 'cinnamon|nutmeg|clove'], ['matcha', 'matcha|tea'], ['rice', 'rice'], ['bread', 'bread|bun|bagel|tortilla|toast|crumb'],
  ['beans', 'bean|lentil'], ['seeds', 'seed|sesame|chia|quinoa'], ['nuts', 'nut|almond|cashew|pecan'], ['chicken', 'chicken|turkey|duck'],
  ['meat', 'beef|steak|pork|lamb|mince|bacon|ham|sausage|meat'], ['shrimp', 'shrimp|prawn|crab|lobster'], ['fish', 'fish|salmon|tuna|cod|mackerel'], ['salt', 'salt'],
]
const dishes: [string, string][] = [
  ['d_steamedegg', 'steamed egg|custard|chawanmushi'], ['d_tomatoegg', 'tomato (?:and )?egg|egg (?:and )?tomato|scrambled'], ['d_pancakes', 'pancake|waffle|crepe'],
  ['d_oats', 'oats|oatmeal|porridge|granola'], ['d_pudding', 'pudding|chia|parfait|yogurt bowl|smoothie'], ['d_mug', 'mug|latte|cocoa|coffee|tea$'],
  ['d_matchacookies', 'matcha.*cookie'], ['d_cookies', 'cookie|biscuit'], ['d_mousse', 'mousse|ice cream|shake'], ['d_truffles', 'truffle|energy ball|bites'],
  ['d_bars', '\\bbars?\\b|brownie|cheesecake'], ['d_cake', 'cake|pie|tart'], ['d_soup', 'tang ?yuan|soup|wonton|congee'], ['d_mochi', 'mochi|daifuku|dumpling|bun'],
  ['d_lasagna', 'lasagn'], ['d_rolls', 'roll|wrap|burrito|taco'], ['d_bread', 'bread|loaf|toast|sandwich'], ['d_cucumber', 'cucumber'],
  ['d_greensauce', 'sauce|pesto|dip|guacamole|hummus|salsa|dressing'], ['d_salad', 'salad|slaw'], ['d_curry', 'curry|chili|stew|chilli'],
  ['d_noodles', 'noodle|ramen|udon|pho|soba|pad thai'], ['d_pasta', 'pasta|spaghetti|macaroni|gnocchi'], ['d_rice', 'rice|bowl|bibimbap|poke'],
  ['d_tofu', 'tofu'], ['d_eggs', 'eggs?\\b|omelet'], ['d_fish', 'fish|salmon|cod|tuna|chicken|steak|beef|pork|shrimp'],
]
const compile = (list: [string, string][]) => list.map(([art, words]) => [art, new RegExp(`\\b(?:${words.replaceAll('|', '|\\b')})`, 'i')] as const)
const ingredientArt = compile(ingredients), dishArt = compile(dishes)

/** The drawing for "2 tbsp butter", or a plain labelled jar if there isn't one. */
export const drawingOf = (ingredient: string) => ingredientArt.find(([, words]) => words.test(ingredient))?.[0] ?? 'jar'

export const drawingOfDish = (title: string) => dishArt.find(([, words]) => words.test(title))?.[0] ?? 'd_plate'

/**
 * The ingredients for the pile on the first page. Everything in the recipes has a small say, and what was cooked
 * lately or is planned next has a big one that halves every three days, so the pile shifts a little at a time.
 */
export function bannerDrawings(book: Book, most: number, day = today()): string[] {
  const scores = new Map<string, number>()
  const age = (other: string) => Math.round((dateOf(day).getTime() - dateOf(other).getTime()) / 86_400_000)
  for (const recipe of book.recipes) {
    const lately = recipe.cookedOn.map(age).filter((days) => days >= 0 && days <= 14).reduce((sum, days) => sum + 0.5 ** (days / 3), 0)
    const soon = book.plan.some((p) => p.recipeId === recipe.id && p.day >= day && p.day <= addDays(day, 2)) ? 0.5 : 0
    for (const drawing of new Set(recipe.ingredients.map(drawingOf))) {
      if (drawing !== 'jar') scores.set(drawing, (scores.get(drawing) ?? 0) + 0.08 + lately + soon)
    }
  }
  // Hands out places one by one. Favorites can take up to three. The square root keeps one big meal from taking over.
  const pile = new Map<string, number>(), order: string[] = []
  while (order.length < most) {
    const [next] = [...scores].filter(([drawing]) => (pile.get(drawing) ?? 0) < 3)
      .sort(([a, x], [b, y]) => Math.sqrt(y) / ((pile.get(b) ?? 0) + 1) - Math.sqrt(x) / ((pile.get(a) ?? 0) + 1))
    if (!next) break
    pile.set(next[0], (pile.get(next[0]) ?? 0) + 1)
    order.push(next[0])
  }
  return order
}
