import type { Recipe } from './recipe'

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

/** The ingredients that show up most across recipes, for the pile on the first page. */
export function commonDrawings(recipes: Recipe[], most: number): string[] {
  const counts = new Map<string, number>()
  for (const drawing of recipes.flatMap((r) => r.ingredients.map(drawingOf))) {
    if (drawing !== 'jar') counts.set(drawing, (counts.get(drawing) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, most).map(([drawing]) => drawing)
}
