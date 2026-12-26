import type { Book } from './book'
import { addDays, dateOf, today } from './days'
import { householdDrawing } from './household'

/** Which drawing goes with which words. Checked in order, so "peanut butter" comes before "butter". */
const ingredients: [string, string][] = [
  ['peanutbutter', 'peanut butter|almond butter|nut butter|tahini'], ['cottagecheese', 'cottage cheese|ricotta|cream cheese'],
  ['icecream', 'ice ?cream|gelato|sorbet|popsicle|frozen yogurt'], ['broth', '(?:\\w+ )?(?:broth|stock)\\b'], ['cereal', 'cereal|corn ?flakes|cheerios|muesli'],
  ['chips', '(?:potato|tortilla|corn|veggie|pita) chips|crisps|doritos|nachos|popcorn|pretzel'], ['juice', '(?:orange|apple|grape|cranberry|pineapple|tomato|mango|fruit) juice|lemonade|smoothie'],
  ['coffee', 'coffee|espresso'], ['mayo', 'mayo'], ['mustard', 'mustard(?! seed)'], ['jar', 'jam\\b|jelly|marmalade|preserves|salsa|pickles|kimchi|sauerkraut'], ['pizza', '(?:frozen )?pizza'],
  ['soysauce', 'soy sauce|soy|tamari|shoyu'], ['sweetpotato', 'sweet potato|yam'], ['chickpea', 'chickpea|garbanzo|hummus'],
  ['milk', 'coconut milk|oat milk|almond milk|milk|cream'], ['spice', 'garlic powder|onion powder|cumin|paprika|curry|turmeric|spice|seasoning|black pepper|pepper flake|gochugaru|msg|bouillon'],
  ['baking', 'baking|yeast|starch|cream of tartar'], ['sauce', 'fish sauce|oyster sauce|hot sauce|tomato sauce|tomato paste|ketchup|sriracha|sauce|miso|gochujang|mirin|sake'],
  ['vinegar', 'vinegar'], ['jalapeno', 'jalape'], ['chili', 'chili oil|chili|chile'], ['oil', 'oil|ghee'], ['chocolate', 'chocolate|cocoa'],
  ['noodles', 'noodle|ramen|udon|spaghetti|vermicelli|soba|crispy'], ['pasta', 'pasta|macaroni|penne|lasagn'],
  ['scallion', 'scallion|green onion|spring onion|chive|leek'], ['redonion', 'onion|shallot'], ['garlic', 'garlic'], ['ginger', 'ginger'],
  ['egg', 'eggs?\\b'], ['tomato', 'tomato'], ['cucumber', 'cucumber|zucchini|pickle'], ['eggplant', 'eggplant|aubergine'], ['radish', 'radish|beets?\\b|beetroot|turnip'], ['cabbage', 'cabbage'],
  ['lettuce', 'lettuce|salad'], ['spinach', 'spinach|kale|greens|bok choy|chard|basil|mint'], ['cilantro', 'cilantro|parsley|coriander|dill|herb'],
  ['carrot', 'carrot'], ['tofu', 'tofu|tempeh'], ['edamame', 'edamame|soybean'], ['peas', 'peas?\\b'], ['avocado', 'avocado|guacamole'],
  ['corn', 'corn'], ['potato', 'potato'], ['pumpkin', 'pumpkin|squash'], ['mushroom', 'mushroom'], ['broccoli', 'broccoli'], ['cauliflower', 'cauliflower'], ['celery', 'celery'], ['asparagus', 'asparagus'],
  ['greenbeans', '(?:green|string|french|runner) beans?|snap peas'],
  ['pepper', 'bell pepper|peppers|capsicum'], ['spice', 'pepper'], ['lemon', 'lemon'], ['lime', 'lime'], ['orange', 'orange|mandarin|clementine|tangerine|grapefruit'], ['apple', 'apple|pear'],
  ['banana', 'banana'], ['berry', 'berr|cherr|cranberr'], ['cheese', 'cheese|parmesan|mozzarella|feta|cheddar'], ['butter', 'butter|margarine'],
  ['yogurt', 'yogurt|yoghurt|skyr'], ['oats', 'oat|granola'], ['flour', 'flour'], ['sugar', 'sugar|sweetener'], ['syrup', 'syrup|molasses'], ['honey', 'honey|agave'],
  ['vanilla', 'vanilla|\\w+ extract'], ['cinnamon', 'cinnamon|nutmeg|clove'], ['matcha', 'matcha|teas?\\b'], ['wine', '(?:\\w+ )?wine\\b|prosecco|champagne'], ['rice', 'rice'], ['bread', 'bread|bun|bagel|tortilla|toast|crumb'],
  ['beans', 'bean|lentil'], ['seeds', 'seed|sesame|chia|quinoa'], ['nuts', 'nut|almond|cashew|pecan'], ['chicken', 'chicken|turkey|duck'],
  ['meat', 'beef|steak|pork|lamb|mince|bacon|ham\\b|sausage|meat'], ['shrimp', 'shrimp|prawn|crab|lobster'], ['fish', 'fish|salmon|tuna|cod\\b|mackerel'], ['salt', 'salt'],
  ['soda', 'soda|cola\\b|coke\\b|sprite|(?:ginger|root) beer|ginger ale|seltzer|sparkling water|tonic|energy drink'], ['beer', 'beers?\\b|cider|lager'],
  ['chips', 'chips'], ['crackers', 'cracker'], ['candy', 'candy|candies|gumm|marshmallow|lollipop|chewing gum'], ['d_cookies', 'cookie|biscuit|oreo'], ['d_cake', 'cakes?\\b'],
  ['grapes', 'grapes?\\b'], ['peach', 'peach|nectarine|apricot|plum'], ['mango', 'mango|papaya'], ['pineapple', 'pineapple'], ['watermelon', 'watermelon|melon|cantaloupe'], ['kiwi', 'kiwi'],
  ['coconut', 'coconut'], ['olives', 'olive'], ['juice', 'juice'], ['water', 'water\\b'],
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

/** The drawing for "2 tbsp butter" or "paper towels", or a cilantro leaf if there isn't one. */
export const drawingOf = (ingredient: string) => householdDrawing(ingredient) ?? ingredientArt.find(([, words]) => words.test(ingredient))?.[0] ?? 'leaf'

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
      if (drawing !== 'leaf' && drawing !== 'water') scores.set(drawing, (scores.get(drawing) ?? 0) + 0.08 + lately + soon)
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
