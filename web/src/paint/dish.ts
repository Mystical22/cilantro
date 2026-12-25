import type { Recipe } from '../core/recipe'
import { bits, bowl, C, citrus, cookie, dots, E, fried, frond, G, L, leaf, many, P, plate, R, reseed, rnd, slice, strands } from './brush.js'

/** What the painter needs to know about a recipe. */
export type Subject = Pick<Recipe, 'id' | 'title' | 'ingredients' | 'vibes' | 'look'>

/** How one ingredient looks on a plate. Drawn around 0,0 and about 30 wide, or 8 wide if it's sprinkled. */
interface Piece {
  words: string
  color: string
  /** One or two big ones on top, a handful mixed in, or lots of little ones. */
  size: 'top' | 'chunk' | 'sprinkle'
  /** Fine on cakes, porridge and drinks. */
  isSweet?: boolean
  draw: () => string
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd(list.length)) % list.length]
const put = (drawing: string, x: number, y: number, turn = 0, scale = 1) => G(drawing, `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${scale.toFixed(2)})`)
const cube = (top: string, side: string) => R(-12, -11, 24, 24, side, 4) + R(-12, -13, 24, 20, top, 4)
const wheel = (skin: string, flesh: string) => G(citrus(0, 0, 44, skin, '#fdf4d8', flesh), 'scale(.42)')
const herb = () => frond(0, 0, 25, 0, '#4d8f3d', '#2a6030') + (rnd() > 0.5 ? frond(13, 9, 17, 60, '#2f6b32', '#1c4a25') : '')
const swirl = (color: string, line: string) => E(0, 0, 20, 15, color, -15) + L('M-11 2C-8 -9 9 -10 10 0C10 7 -2 8 -3 1', line, 3)
const ball = (color: string, light: string, r = 9) => C(0, 0, r, color) + C(-r * 0.3, -r * 0.35, r * 0.3, light)
const strip = (color: string, light: string) => L('M-14 5C-6 -9 6 -9 14 4', color, 8) + L('M-10 1C-4 -6 3 -7 8 -3', light, 2)

/** Checked in order, so "sweet potato" comes before "potato". */
const pieces: Piece[] = [
  { words: 'eggplant|aubergine', color: '#5b2f5e', size: 'chunk', draw: () => C(0, 0, 15, '#4f2852') + C(0, 0, 12, '#efe2bd') + many(5, () => E(rnd(-6, 6), rnd(-6, 6), 1.6, 1, '#b99a62')) },
  { words: 'eggs?\\b', color: '#f6c94a', size: 'top', draw: () => rnd() > 0.45 ? fried(0, 0, 0.62) : E(0, 0, 17, 21, '#fffaf0', 0, 'stroke="#e9d9b4" stroke-width="2"') + C(0, 2, 10, '#f1a724') + E(-3, -1, 3, 2, '#fbd779') },
  { words: 'strawberr', color: '#cf3a35', size: 'chunk', isSweet: true, draw: () => P('M0 15C-16 4 -15 -11 0 -10C15 -11 16 4 0 15Z', '#cf3a35') + P('M0 9C-8 2 -8 -6 0 -5C8 -6 8 2 0 9Z', '#f1a097') + leaf(-4, -11, 6, 10, -60, '#4c8a3a', '#2c5d2b') + leaf(4, -11, 6, 10, 60, '#5b9a44', '#2c5d2b') },
  { words: 'raspberr|cranberr|cherr(?!y tomato)|pomegranate', color: '#a8263f', size: 'chunk', isSweet: true, draw: () => dots(8, 9, (x, y) => C(x, y, 4.2, '#a8263f') + C(x - 1, y - 1.5, 1.3, '#e58f9a'), 0, 0) },
  { words: 'blueberr|blackberr|berr|grapes?\\b|currant|acai', color: '#3f4a80', size: 'chunk', isSweet: true, draw: () => put(ball('#3f4a80', '#8d97c4', 9), -6, 2) + put(ball('#4a5690', '#9aa4d0', 8), 8, -4) },
  { words: 'banana|plantain', color: '#f3dc8c', size: 'chunk', isSweet: true, draw: () => C(0, 0, 14, '#ecc94e') + C(0, 0, 11.5, '#fbefc0') + many(3, (i) => G(E(0, -4, 1.4, 2.8, '#b98e3c'), `rotate(${i * 120})`)) },
  { words: 'pineapple', color: '#f3c53c', size: 'chunk', isSweet: true, draw: () => P('M-13 9L-8 -11L9 -11L14 9Z', '#f3c53c') + L('M-7 4L-3 -7M1 6L1 -7M9 4L5 -7', '#d79a28', 2.5) },
  { words: 'mango|peach|apricot|papaya|nectarine', color: '#f3a23c', size: 'chunk', isSweet: true, draw: () => cube('#f7b450', '#e08a2c') },
  { words: 'watermelon', color: '#e2564a', size: 'chunk', draw: () => P('M-16 -7L16 -7Q12 15 0 16Q-12 15 -16 -7Z', '#4c8a3a') + P('M-13 -7L13 -7Q10 10 0 11Q-10 10 -13 -7Z', '#e2564a') + many(4, (i) => E(-6 + i * 4, i % 2 ? 4 : -2, 1.3, 2, '#3a2418')) },
  { words: 'apple|pear', color: '#f3e3b0', size: 'chunk', isSweet: true, draw: () => P('M-15 -4C-10 14 10 14 15 -4C8 -9 -8 -9 -15 -4Z', '#c8432f') + P('M-12 -5C-8 9 8 9 12 -5C6 -8 -6 -8 -12 -5Z', '#fbf0cd') },
  { words: 'raisin|sultana', color: '#4a2436', size: 'sprinkle', isSweet: true, draw: () => E(0, 0, 6, 4, '#4a2436') + E(-2, -1, 2, 1, '#8a5a70') },
  { words: 'kiwi', color: '#9cc04a', size: 'chunk', isSweet: true, draw: () => C(0, 0, 14, '#7a5a34') + C(0, 0, 12, '#9cc04a') + C(0, 0, 4, '#eef0c4') + many(8, (i) => G(E(0, -6.5, 1.1, 2, '#2f2a1c'), `rotate(${i * 45})`)) },
  { words: 'figs?\\b|\\bdates?\\b|prune', color: '#6b2f4a', size: 'chunk', isSweet: true, draw: () => C(0, 0, 13, '#5a2a48') + C(0, 0, 9, '#c8607a') + dots(7, 6, (x, y) => C(x, y, 1.1, '#f3dca0'), 0, 0) },
  { words: 'lemon', color: '#f5d049', size: 'top', isSweet: true, draw: () => wheel('#efc02e', '#f5d049') },
  { words: 'lime', color: '#a9cf5c', size: 'top', isSweet: true, draw: () => wheel('#4c8a3a', '#b5d86a') },
  { words: 'orange|mandarin|clementine|grapefruit|yuzu', color: '#f09a38', size: 'top', isSweet: true, draw: () => wheel('#e07f24', '#f3a748') },
  { words: 'sweet potato|yam|butternut', color: '#e07a2c', size: 'chunk', draw: () => cube('#ec8f3e', '#c4621c') },
  { words: 'pumpkin|squash|kabocha', color: '#e88f34', size: 'chunk', draw: () => P('M-16 6C-10 -16 10 -16 16 6C8 0 -8 0 -16 6Z', '#e88f34') + L('M-16 6C-10 -16 10 -16 16 6', '#3f6b34', 3.5) },
  { words: 'potato|gnocchi', color: '#ecc66a', size: 'chunk', draw: () => P('M-13 -6C-8 -14 10 -13 14 -4C15 8 4 13 -6 11C-15 9 -16 1 -13 -6Z', '#d9a548') + P('M-10 -5C-6 -10 8 -10 11 -3C11 5 3 8 -5 7C-12 6 -12 0 -10 -5Z', '#f3d57f') },
  { words: 'tomato', color: '#d23f28', size: 'chunk', draw: () => P('M-15 4C-13 -16 13 -16 15 4C9 13 -9 13 -15 4Z', '#cc3a25') + P('M-9 3C-8 -9 8 -9 9 3C5 8 -5 8 -9 3Z', '#ee8562') + E(-4, 0, 1.6, 2.6, '#f7dc9a') + E(4, 0, 1.6, 2.6, '#f7dc9a') },
  { words: 'cucumber|zucchini|courgette|pickle', color: '#a9c96c', size: 'chunk', draw: () => slice(15, '#3b7434', '#d6e6a6', '#f3f6d4') },
  { words: 'carrot', color: '#e67a2a', size: 'chunk', draw: () => C(0, 0, 12, '#dd6d20') + C(0, 0, 9, '#f08d3c') + C(0, 0, 3.5, '#f7b36a') },
  { words: 'broccoli|cauliflower', color: '#4c8a3a', size: 'chunk', draw: () => L('M0 4L1 15', '#a9c974', 8) + L('M-1 6L-7 10M2 6L8 10', '#a9c974', 5) + many(6, (i) => C(-11 + (i % 3) * 11, i < 3 ? -2 : -10, 8, ['#4c8a3a', '#3a7431', '#5f9f47'][i % 3])) },
  { words: 'asparagus|green bean|string bean', color: '#6b9f42', size: 'chunk', draw: () => many(2, (i) => L(`M-17 ${-4 + i * 9}L13 ${-7 + i * 9}`, i ? '#5b9340' : '#79ad4c', 5) + leaf(15, -7 + i * 9, 7, 12, 82, '#3f7434', '#2c5d2b')) },
  { words: 'spinach|kale|greens|bok choy|choi|chard|arugula|rocket|watercress|basil|mint|sage|nori|seaweed', color: '#3f7f38', size: 'chunk', draw: () => leaf(-5, 0, 15, 30, -30, '#3f7f38', '#8db36b') + leaf(7, 1, 13, 26, 35, '#5b9a44', '#a9cf7c') },
  { words: 'lettuce|romaine|mixed leaves|salad leaves', color: '#94c558', size: 'chunk', draw: () => P('M0 16C-24 8 -22 -16 -6 -20C2 -15 6 -23 14 -18C26 -8 18 10 0 16Z', '#94c558') + L('M0 13L3 -12', '#dbe9a8', 3) },
  { words: 'cabbage|kimchi|sauerkraut|slaw', color: '#8a4a86', size: 'chunk', draw: () => many(4, (i) => L(`M${-14 + rnd(4)} ${-9 + i * 6}Q0 ${-16 + i * 7} ${14 - rnd(4)} ${-7 + i * 6}`, i % 2 ? '#8a4a86' : '#c79ac6', 4)) },
  { words: 'radish|beet|turnip', color: '#c8436a', size: 'chunk', draw: () => C(0, 0, 13, '#c8436a') + C(0, 0, 10.5, '#fbeef0') + L('M-5 -2L5 3M-3 5L4 -5', '#f0c9d2', 1.5) },
  { words: 'mushroom|shiitake|truffle', color: '#b98f64', size: 'chunk', draw: () => P('M-15 1C-15 -17 15 -17 15 1C10 4 6 2 5 1L6 13C3 16 -3 16 -6 13L-5 1C-6 2 -10 4 -15 1Z', '#a87c50') + P('M-11 -1C-10 -12 10 -12 11 -1C6 -4 3 -2 2 0L3 11L-3 11L-2 0C-3 -2 -6 -4 -11 -1Z', '#ecd9b8') },
  { words: 'jalape|serrano|okra', color: '#4c8a3a', size: 'chunk', draw: () => C(0, 0, 10, '#3f7f38') + C(0, 0, 7, '#c9e09a') + many(3, (i) => G(E(0, -3.5, 1.6, 2.2, '#f7f1d8'), `rotate(${i * 120})`)) },
  { words: 'chil[ie]|chilli|cayenne|gochugaru|pepper flake', color: '#c8302c', size: 'sprinkle', draw: () => E(0, 0, 4.4, 2.4, '#c8302c') },
  { words: '(?:bell|red|green|yellow|sweet) peppers?|capsicum|pimento', color: '#d8452c', size: 'chunk', draw: () => pick([strip('#d8452c', '#f0917a'), strip('#efb52e', '#fbe08a'), strip('#5b9a44', '#a9cf7c')]) },
  { words: 'avocado|guacamole', color: '#bfd16a', size: 'top', draw: () => many(4, (i) => put(P('M-4 -18C4 -14 6 8 0 18C-7 10 -9 -10 -4 -18Z', '#5f8a3a') + P('M-3 -15C2 -11 4 7 0 14C-5 7 -6 -9 -3 -15Z', i % 2 ? '#dbe28e' : '#cfdb7c'), -13 + i * 9, 0, -14 + i * 9)) },
  { words: 'edamame|\\bpeas?\\b|broad bean|fava', color: '#7fb548', size: 'sprinkle', draw: () => ball('#7fb548', '#cfe59a', 5.5) },
  { words: 'corn\\b|sweetcorn', color: '#f3c53c', size: 'sprinkle', draw: () => R(-4, -4, 8, 9, '#f3c53c', 3) + C(-1, -1, 1.5, '#fbe59a') },
  { words: 'chickpea|garbanzo', color: '#e3bd74', size: 'sprinkle', draw: () => ball('#dfb467', '#f7dfa8', 6) },
  { words: 'bean ?sprout|sprouts?\\b(?<!brussels sprouts?)', color: '#f7efd2', size: 'sprinkle', draw: () => L('M-9 3Q0 -6 9 1', '#f7efd2', 2.6) + C(9, 1, 3, '#e6cf7c') },
  { words: 'bean|lentil|dal\\b', color: '#6b2f2a', size: 'sprinkle', draw: () => E(0, 0, 7, 4.6, '#6b2f2a') + E(-2, -1.5, 2.2, 1, '#b9766a') },
  { words: 'olive|caper', color: '#5a5a2c', size: 'chunk', draw: () => C(0, 0, 8, '#4a4326') + C(0, 0, 3.2, '#c8432f') },
  { words: 'scallion|green onion|spring onion|chive|leek', color: '#5b9a44', size: 'sprinkle', draw: () => C(0, 0, 4.4, '#5b9a44') + C(0, 0, 1.9, '#dcebae') },
  { words: 'onion|shallot', color: '#a565a0', size: 'chunk', draw: () => many(3, (i) => L(`M${-14 + i * 4} 5C${-11 + i * 3} ${-13 + i * 5} ${11 - i * 3} ${-13 + i * 5} ${14 - i * 4} 5`, i % 2 ? '#d9b3d4' : '#9a5794', 3.4)) },
  { words: 'cilantro|coriander|parsley|dill|thyme|rosemary|herb|oregano|tarragon', color: '#4d8f3d', size: 'top', draw: herb },
  { words: 'tofu|tempeh|paneer|halloumi', color: '#fbf1dc', size: 'chunk', draw: () => cube('#fffaf0', '#dcc89c') },
  { words: 'shrimp|prawn|crab|lobster|scallop|squid', color: '#ee8c66', size: 'chunk', draw: () => L('M12 -10C-6 -17 -18 2 -4 11C2 14 8 11 9 7', '#ee8c66', 9) + L('M-8 -9L-4 -4M-12 1L-6 1M-4 11L-1 5', '#fbd0b8', 2.4) + P('M10 7L18 4L16 13Z', '#d9603c') },
  { words: 'bacon|prosciutto|pancetta|\\bham\\b', color: '#b5402f', size: 'chunk', draw: () => L('M-16 -3C-9 -10 -5 5 2 -2C8 -8 11 3 16 -3', '#a8382a', 12) + L('M-16 -3C-9 -10 -5 5 2 -2C8 -8 11 3 16 -3', '#f3c0a4', 3.5) },
  { words: 'sausage|pepperoni|chorizo|salami|hot ?dog', color: '#b5402f', size: 'chunk', draw: () => C(0, 0, 13, '#8e2f20') + C(0, 0, 11, '#bf4a34') + many(6, () => C(rnd(-7, 7), rnd(-7, 7), 1.5, '#eeb59c')) },
  { words: 'chicken|turkey|duck', color: '#d9a262', size: 'chunk', draw: () => P('M-16 3C-15 -10 8 -14 16 -5C18 5 6 12 -4 11C-12 11 -16 9 -16 3Z', '#b9743a') + P('M-13 2C-12 -7 7 -10 13 -4C14 3 5 8 -4 8C-10 8 -13 6 -13 2Z', '#f0d3a4') + L('M-6 -4L-3 5M2 -6L5 4', '#d9b27c', 2) },
  { words: 'beef|steak|pork|lamb|mince|brisket|meat|veal|venison', color: '#7c3a24', size: 'chunk', draw: () => P('M-16 3C-14 -11 9 -13 16 -4C17 6 6 12 -4 11C-13 11 -16 9 -16 3Z', '#5b2a1a') + P('M-12 2C-10 -7 7 -9 12 -3C12 4 5 7 -4 7C-10 7 -12 6 -12 2Z', '#b5564a') + L('M-7 1L6 -3', '#d98a7c', 2) },
  { words: 'salmon|trout', color: '#ee8a5c', size: 'chunk', draw: () => R(-15, -10, 30, 20, '#ee8a5c', 5) + L('M-9 -8C-4 -2 -4 3 -9 8M0 -8C5 -2 5 3 0 8M8 -8C12 -3 12 3 8 8', '#fbc7a6', 2.4) },
  { words: 'tuna|\\bfish\\b|\\bcod\\b|halibut|snapper|mackerel|sardine|anchov|tilapia|sea ?bass', color: '#f3e0c4', size: 'chunk', draw: () => R(-15, -10, 30, 20, '#d9a868', 6) + R(-12, -7, 24, 14, '#fbf0dc', 4) + L('M-4 -6C0 -2 0 2 -4 6M5 -6C9 -2 9 2 5 6', '#e3cba0', 2) },
  { words: 'feta|goat cheese|cottage cheese|ricotta|mozzarella|burrata|cream cheese|mascarpone', color: '#fffaf0', size: 'chunk', isSweet: true, draw: () => many(3, (i) => E([-7, 6, 0][i], [2, 4, -7][i], 8, 6.5, i ? '#fffaf0' : '#f3e9d4', i * 40)) },
  { words: 'cheese|parmesan|cheddar|gruyere|pecorino|gouda', color: '#f0b84a', size: 'sprinkle', draw: () => L('M-7 0L7 1', '#f3c55c', 3.4) },
  { words: 'chocolate|cocoa nib|nutella|oreo', color: '#4a2a18', size: 'sprinkle', isSweet: true, draw: () => R(-4.5, -4.5, 9, 9, '#4a2a18', 2) + L('M-2 -2L2 -2', '#8a5a3c', 1.6) },
  { words: 'marshmallow|whipped cream|meringue|ice cream', color: '#fffaf0', size: 'top', isSweet: true, draw: () => swirl('#fffaf0', '#e6d9bf') },
  { words: 'yogh?urt|sour cream|creme fraiche|crème fraîche|labneh|skyr', color: '#fffaf0', size: 'top', isSweet: true, draw: () => swirl('#fffaf0', '#e6d9bf') },
  { words: 'walnut|pecan|almond|cashew|pistachio|hazelnut|peanut|\\bnuts?\\b|granola', color: '#b9824a', size: 'sprinkle', isSweet: true, draw: () => P('M-6 2C-6 -5 4 -7 7 0C4 6 -4 6 -6 2Z', '#b57a40') + L('M-3 1L4 -1', '#e6bf86', 1.6) },
  { words: 'coconut flake|shredded coconut|desiccated', color: '#fffaf0', size: 'sprinkle', isSweet: true, draw: () => L('M-5 2Q0 -4 6 1', '#fffaf0', 3) },
  { words: 'sesame|seeds?\\b|chia|quinoa|furikake|sprinkles', color: '#f3dca0', size: 'sprinkle', isSweet: true, draw: () => E(0, 0, 3, 1.8, pick(['#fbf1d8', '#4a433b'])) },
  { words: 'garlic', color: '#f3e6c0', size: 'sprinkle', draw: () => E(0, 0, 5, 3.4, '#f7ecc8', 0, 'stroke="#d9bd7c" stroke-width="1.2"') },
  { words: 'ginger|lemongrass', color: '#e7c66a', size: 'sprinkle', draw: () => L('M-6 0L6 0', '#e7c66a', 2.6) },
  { words: 'crouton|bread ?crumb|cracker|tortilla chip|panko', color: '#d9a052', size: 'sprinkle', draw: () => R(-5, -5, 10, 10, '#d9a052', 2) + R(-3, -4, 5, 4, '#f0cd8c', 1) },
]
/** These flavor or thicken a dish, but you can't see them on the plate. */
const hidden = /powder|sauce|paste|stock|broth|bouillon|\boil\b|\bmilk\b|starch|flour|vinegar|extract|syrup|seasoning|peanut butter|almond butter|butternut milk|egg wash|sugar|\bcream\b(?! cheese)/i
const compiled = pieces.map((p) => ({ ...p, words: new RegExp(`\\b(?:${p.words.replaceAll('|', '|\\b')})`, 'i') }))
const pieceOf = (text: string) => compiled.find((p) => p.words.test(text))

/** First match wins. Titles say more about a dish than its ingredients do. */
const kinds: [Kind, RegExp][] = [
  ['mug', /hot chocolate|cocoa|cappuccino|espresso|mocha|\bchai\b|hot toddy|mulled/i],
  ['drink', /smoothie|latte|coffee|\btea$|lemonade|juice|cocktail|spritz|soda|milkshake|\bshake|mojito|margarita|martini|sangria|lassi|horchata|punch|kombucha|agua fresca/i],
  ['scoops', /ice cream|sorbet|gelato|affogato|sherbet/i],
  ['pancakes', /pancake|waffle|crepe|crêpe|hotcake|french toast/i],
  ['cookies', /cookie|shortbread|snickerdoodle|macaron/i],
  ['bars', /\bbars?\b|brownie|blondie|fudge|flapjack|tray ?bake/i],
  ['muffins', /muffin|cupcake|scone/i],
  ['cup', /pudding|mousse|custard|panna cotta|parfait|tiramisu|trifle|jello|jelly/i],
  ['pie', /\bpies?\b|\btarts?\b|quiche|galette|cobbler|crumble|\bcrisp\b/i],
  ['cake', /(?<!crab |fish |rice |potato |corn )cakes?\b|cheesecake|\bloaf cake|gateau/i],
  ['balls', /truffle|balls?\b|bites?\b|falafel|fritter|arancini|meatball|crab cake|fish cake|croquette/i],
  ['tray', /lasagn|casserole|gratin/i],
  ['pizza', /pizza|flatbread|focaccia/i],
  ['tacos', /taco|quesadilla|tostada|gyro|fajita/i],
  ['stack', /burger|sandwich|\bblt\b|panini|slider|\bsub\b|bagel|banh mi|grilled cheese/i],
  ['toast', /toast|bruschetta|crostini|tartine/i],
  ['sushi', /sushi|maki|kimbap|gimbap|sashimi/i],
  ['rolls', /\brolls?\b|\bwraps?\b|burrito|enchilada|taquito/i],
  ['dumplings', /dumpling|gyoza|wonton|potsticker|\bbaos?\b|\bbuns?\b|pierogi|mandu|momo|mochi|samosa|empanada/i],
  ['loaf', /bread|\bloaf\b|biscuit|brioche|challah|babka/i],
  ['porridge', /\boats?\b|oatmeal|porridge|granola|acai|yogh?urt bowl|smoothie bowl|chia|congee|muesli/i],
  ['skewers', /skewer|kebab|kabob|satay|yakitori/i],
  ['tray', /moussaka|\bbaked (?:pasta|ziti)|\bbake\b|enchilada/i],
  ['salad', /salad|slaw|ceviche/i],
  ['soup', /soup|tang ?yuan|chowder|ramen|\bpho\b|broth|bisque|hot ?pot|laksa|gazpacho|minestrone|borscht/i],
  ['stew', /curry|stew|\bchil[li]i?\b(?! oil| crisp)|\bdal\b|dahl|gumbo|tagine|masala|goulash|ragout|korma|vindaloo|braise/i],
  ['noodles', /noodle|udon|soba|pad thai|lo mein|chow mein|japchae|vermicelli|stir.?fry with noodles/i],
  ['pasta', /pasta|spaghetti|macaroni|mac (?:and|&|n) cheese|penne|rigatoni|linguine|fettuccine|carbonara|bolognese|alfredo|gnocchi|ravioli|tortellini|orzo|ziti|cacio/i],
  ['rice', /\brice\b|risotto|paella|bibimbap|\bpoke\b|pilaf|biryani|donburi|jambalaya|\bbowl\b/i],
  ['eggs', /\beggs?\b|omelett?e?|frittata|shakshuka|tortilla española|scramble/i],
  ['dip', /\bdip\b|sauce|pesto|guacamole|hummus|salsa|dressing|chutney|relish|\bjam\b|tzatziki|aioli|marinade/i],
  ['main', /salmon|\bcod\b|\bfish\b|steak|chicken|pork|lamb|beef|duck|turkey|ribs?\b|chops?\b|roast|schnitzel|tilapia|halibut|trout|cutlet/i],
]
type Kind = 'mug' | 'drink' | 'scoops' | 'pancakes' | 'cookies' | 'bars' | 'muffins' | 'cup' | 'pie' | 'cake' | 'balls' | 'pizza' | 'tacos' | 'stack' | 'toast' | 'sushi' | 'rolls'
  | 'dumplings' | 'loaf' | 'porridge' | 'skewers' | 'tray' | 'salad' | 'soup' | 'stew' | 'noodles' | 'pasta' | 'rice' | 'eggs' | 'dip' | 'main' | 'mix'

/** What sort of dish it is, from its name, or from what goes into it. */
export function kindOf({ title, ingredients, vibes }: Pick<Subject, 'title' | 'ingredients' | 'vibes'>): Kind {
  const named = kinds.find(([, words]) => words.test(title))?.[0]
  if (named) return named
  const all = ingredients.join('\n'), has = (words: RegExp) => words.test(all)
  if (vibes.includes('drink')) return 'drink'
  if (has(/flour/i) && has(/sugar|honey|syrup/i) && !has(/garlic|onion/i)) return 'cake'
  if (vibes.includes('dessert')) return 'cup'
  if (has(/noodle|udon|soba|ramen/i)) return 'noodles'
  if (has(/pasta|spaghetti|penne|macaroni|linguine|orzo/i)) return 'pasta'
  if (has(/\brice\b(?! vinegar| wine| flour)/i)) return 'rice'
  if (has(/stock|broth/i)) return 'soup'
  if (has(/lettuce|arugula|romaine/i)) return 'salad'
  return 'mix'
}

const match = (text: string, list: [RegExp, string][], otherwise: string) => list.find(([words]) => words.test(text))?.[1] ?? otherwise
const batters = (text: string) => match(text, [
  [/matcha|pistachio/i, '#9cb45a'], [/(?<!white )chocolate(?! chip| chunk)|choco\b|cocoa|brownie|oreo/i, '#5b3420'], [/red velvet/i, '#a8322c'], [/ube|taro/i, '#8f6aa8'], [/pumpkin|carrot|sweet potato/i, '#c9782c'],
  [/ginger|molasses|coffee|cinnamon/i, '#a8662c'], [/lemon|corn/i, '#eac765'],
], '#d79a52')
const batterOf = (title: string, about: string) => (batters(title) === batters('') ? batters(about.replace(/chocolate/gi, '')) : batters(title))
const creamOf = (text: string) => match(text, [
  [/matcha/i, '#b9cc84'], [/strawberr|raspberr|cherr|rose/i, '#f0b3ad'], [/blueberr|ube|taro|lavender/i, '#c3aed4'], [/lemon|mango|passion/i, '#f7dc86'], [/peanut|caramel|coffee|tiramisu/i, '#dcb27a'], [/chocolate|cocoa/i, '#74452b'],
], '#fff6e4')
const broths = (text: string) => match(text, [
  [/green curry/i, '#a9b95c'],
  [/beet|borscht/i, '#a32f4a'], [/kimchi|gochujang|tom yum|laksa|harissa/i, '#cf5a2c'], [/tomato|marinara|bolognese|chill?i\b/i, '#c8492c'], [/pumpkin|squash|carrot soup|sweet potato/i, '#e39a40'], [/curry|turmeric|masala|saffron/i, '#d99a35'],
  [/pesto|spinach|broccoli|split pea/i, '#93ad55'], [/coconut milk|cream|milk|alfredo|carbonara|potato|corn/i, '#f0dba8'], [/mushroom|lentil|beef|soy|miso/i, '#b98546'],
], '#e6c37a')
/** The name decides if it says something about the color. */
const brothOf = (title: string, about = title) => (broths(title) === broths('') ? broths(about) : broths(title))
const drinkOf = (text: string) => match(text, [
  [/matcha|green|spinach|kale|kiwi/i, '#a3bd62'], [/chocolate|cocoa|mocha/i, '#8a5a3c'], [/strawberr|raspberr|watermelon|rose|cranberr/i, '#e58f8a'], [/blueberr|blackberr|acai|ube|taro/i, '#a382b8'], [/mango|orange|peach|carrot|passion|turmeric|pineapple/i, '#f3b04a'],
  [/coffee|espresso|chai|milk tea|latte|horchata/i, '#c49a6c'], [/wine|sangria|hibiscus|cherry|pomegranate/i, '#a8324a'], [/lemon|lime|ginger|mojito|cucumber/i, '#ecebb0'], [/\btea\b/i, '#c9813a'], [/banana|coconut|oat|milk|yogh?urt/i, '#f7ead0'],
], '#f0c27a')

const rims = ['#3a5f8f', '#4a7a4a', '#c8432f', '#d9b24a', '#7a4a68', '#e0a0a0', '#8fb0c4', '#d9a05a', '#3f5b31', '#b5603a', '#e8b7ae', '#5f8f8a']
const rgb = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const isFar = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) > 105
const pale = (color: string) => `#${rgb(color).map((v) => Math.round(v * 0.45 + 137).toString(16).padStart(2, '0')).join('')}`
/** A rim that stands out from the food. */
const rimFor = (food: string) => pick(rims.filter((rim) => isFar(rim, food)))
/** Some plates and bowls have a painted pattern. */
const pattern = (rim: string, r: number) => {
  const paint = isFar(rim, '#fbf5e4') ? '#fbf5e4' : '#3a5f8f'
  return pick([
    () => '', () => '', () => C(100, 100, r, 'none', `stroke="${paint}" stroke-width="3" opacity=".8"`),
    () => many(22, (i) => C(100 + r * Math.cos(i * 0.2856), 100 + r * Math.sin(i * 0.2856), 3, paint, 'opacity=".85"')),
    () => many(26, (i) => G(L(`M0 ${-r - 5}L0 ${-r + 5}`, paint, 3, 'opacity=".8"'), `translate(100 100) rotate(${i * 13.85})`)),
  ])()
}
const onPlate = (food: string, inside?: string) => { const rim = rimFor(food); return plate(rim, inside) + pattern(rim, 81) }
const inBowl = (food: string) => { const rim = rimFor(food); return bowl(rim, food) + pattern(rim, 84) }
const inPan = (food: string) => G(R(168, 88, 40, 24, '#2f2c2a', 8) + C(204, 100, 3, '#8a8378') + C(92, 100, 88, '#3a3633') + C(92, 100, 78, '#26211f') + C(92, 100, 74, food), 'translate(0 0)')
const shine = () => L('M48 74C56 58 68 48 84 44', '#ffffff70', 5) + L('M44 88L46 82', '#ffffff70', 5)

/** Eggs go into these, not on top. */
const eggless: Kind[] = ['pie', 'balls', 'dumplings', 'tray', 'main', 'pasta', 'dip', 'rolls', 'pizza', 'tacos', 'skewers']

/** Paints a dish made of the recipe's own ingredients. The same recipe always comes out the same. */
export function paintDish(subject: Subject): string {
  const { title, ingredients } = subject
  reseed([...`${subject.id}/${subject.look}`].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 17))
  // The first few numbers are alike for similar seeds.
  for (let i = 0; i < 6; i++) rnd()
  const kind = kindOf(subject), about = [title, ...ingredients].join('\n')
  const isBaked = ['mug', 'drink', 'scoops', 'pancakes', 'cookies', 'bars', 'muffins', 'cup', 'cake', 'loaf', 'porridge'].includes(kind)
    || (kind === 'pie' && !/quiche|pot pie|chicken|onion|spinach|meat|cheese(?!cake)/i.test(title))

  // What's in the name comes first, then the rest in the order it was written.
  const named = title.split(/\s+(?:and|with|&)\s+|[\s,]+/i)
  const seen = [...named.map((w, i) => `${w} ${named[i + 1] ?? ''}`).filter((w) => pieceOf(w.split(' ')[0]) || !hidden.test(w)), ...ingredients.filter((i) => !hidden.test(i))]
  const found = [...new Set(seen.map(pieceOf).filter((p) => p !== undefined))].filter((p) => (!isBaked || p.isSweet) && !(p.color === '#f6c94a' && eggless.includes(kind)))
  const chunks = found.filter((p) => p.size === 'chunk').slice(0, 5)
  const tops = found.filter((p) => p.size === 'top').slice(0, 2)
  const sprinkles = found.filter((p) => p.size === 'sprinkle').slice(0, 3)

  /** A mix of everything, spread over a circle. */
  const scatter = (n: number, r: number, of = chunks, x = 100, y = 100, scale = 1) =>
    of.length ? dots(n, r, (a, b, i) => put(of[i % of.length].draw(), a, b, rnd(360), scale * rnd(0.88, 1.12)), x, y) : ''
  const dust = (n: number, r: number, x = 100, y = 100, scale = 1) =>
    sprinkles.map((p, i) => (i ? put(dots(Math.round(n / sprinkles.length), r, (a, b) => put(p.draw(), a, b, rnd(360), scale)), x - 100, y - 100) : dots(Math.round(n / sprinkles.length), r, (a, b) => put(p.draw(), a, b, rnd(360), scale), x, y))).join('')
  /** The best bits go on last, a little off center. */
  const crown = (r = 24, scale = 1.15, x = 100, y = 100) => {
    const from = rnd(6.28)
    return tops.map((p, i) => put(p.draw(), x + r * Math.cos(from + i * 2.6), y + r * Math.sin(from + i * 2.6), rnd(-30, 30), scale)).join('')
  }
  /** Each ingredient in its own corner, like a poke bowl. */
  const corners = () => {
    const from = rnd(6.28)
    return chunks.map((p, i) => { const a = from + (i / chunks.length) * 6.28; return dots(chunks.length > 3 ? 4 : 5, 21, (x, y) => put(p.draw(), x, y, rnd(-40, 40), 0.88), 100 + 42 * Math.cos(a), 100 + 42 * Math.sin(a)) }).join('')
  }
  const mixed = (n: number, r: number) => (chunks.length > 2 && rnd() > 0.5 ? corners() : scatter(n, r))
  const colors = found.map((p) => p.color)
  const batter = batterOf(title, about), cream = creamOf(about), broth = brothOf(title, about)

  switch (kind) {
    case 'drink':
    case 'mug': {
      const color = drinkOf(title + (drinkOf(title) === drinkOf('') ? about : ''))
      if (kind === 'mug' || (/latte|coffee|tea/i.test(title) && !/iced|cold|milk tea|boba/i.test(title))) {
        const cup = rimFor(color)
        return E(100, 176, 76, 15, '#d8cdb4') + L('M148 90C190 84 190 146 142 146', cup, 14) + P('M44 62L152 62L144 162C142 176 134 180 122 180L74 180C62 180 54 176 52 162Z', cup) + E(98, 62, 54, 17, '#fbf5e4') + E(98, 63, 48, 13.5, color)
          + (/latte|cappuccino|chocolate|chai|mocha/i.test(title) ? P('M98 74C78 64 82 54 92 56C96 57 98 60 98 61C98 60 101 57 105 56C115 54 118 64 98 74Z', '#fbf0dc') : L('M74 60C84 55 96 55 104 58', '#ffffff80', 4))
          + L('M80 38C74 28 88 24 82 12M106 38C100 28 114 24 108 12', '#cbbfa6', 4, 'opacity=".7"') + many(4, (i) => C(66 + i * 21, 122 + (i % 2) * 14, 6, '#fbf5e4', 'opacity=".8"')) + L('M58 84L62 148', '#ffffff60', 5)
      }
      const garnish = tops.find((p) => p.color !== '#fffaf0') ?? chunks[0]
      return L('M118 60L140 4L156 2', pick(['#c8432f', '#3a5f8f', '#4a7a4a']), 7) + P('M56 28L144 28L132 178Q130 190 118 190L82 190Q70 190 68 178Z', '#dfe9e6') + P('M59 48L141 48L131 174Q129 184 117 184L83 184Q71 184 69 174Z', color)
        + P('M59 48L141 48L138 82Q118 92 100 82Q80 72 61 80Z', '#ffffff50') + many(4, (i) => put(R(-12, -12, 24, 24, '#ffffff90', 4) + L('M-7 -7L2 -7', '#fff', 2.5), [80, 114, 92, 120][i], [66, 74, 100, 112][i], rnd(-30, 30)))
        + scatter(4, 26, chunks, 100, 140, 0.62) + dust(8, 24, 100, 140, 0.7) + L('M70 62L78 160', '#ffffff90', 5) + (garnish ? put(garnish.draw(), 62, 34, -14, 1.25) : '') + (/mint|mojito/i.test(about) ? leaf(92, 32, 17, 34, -30, '#4c8a3a', '#2c5d2b') + leaf(108, 30, 17, 34, 24, '#5b9a44', '#2f6b32') : '')
    }
    case 'scoops': {
      const dish = rimFor(cream)
      return E(100, 184, 44, 8, '#d8cdb4') + R(92, 140, 16, 42, dish, 4) + [[66, 84], [134, 84], [100, 56]].map(([x, y], i) => C(x, y, 33, ['#fff6e4', cream, pale(colors[0] ?? '#e58f8a')][i]) + E(x - 10, y - 12, 11, 6, '#ffffff80', -30) + dust(6, 22, x, y, 0.75)).join('') + P('M30 92L170 92C168 130 138 150 100 150C62 150 32 130 30 92Z', dish) + L('M44 104C50 124 62 132 74 138', '#ffffff70', 5) + (chunks[0] ? put(chunks[0].draw(), 100, 24, 0, 1.1) : C(100, 20, 8, '#c8302c')) + crown(30, 0.8, 100, 60)
    }
    case 'pancakes': {
      const isWaffle = /waffle/i.test(title)
      return onPlate(batter) + many(4, (i) => { const x = 100 + rnd(-3, 3), y = 114 - i * 6; return isWaffle ? R(x - 46, y - 46, 92, 92, '#a8662c', 16) + R(x - 46, y - 49, 92, 92, '#e0a95a', 16) : C(x, y, 55, '#a8662c') + C(x, y - 3, 55, i === 3 ? (batter === '#d79a52' ? '#e0a95a' : batter) : '#f0cd8c') })
        + (isWaffle ? many(16, (i) => R(62 + (i % 4) * 20, 54 + Math.floor(i / 4) * 20, 15, 15, '#b9743a', 3)) : '') + (rnd() > 0.4 || !chunks.length ? P('M66 84C80 66 126 66 138 86C146 98 132 104 136 126C130 136 124 120 120 110C104 116 92 106 84 118C76 126 78 104 66 84Z', '#a4551f', 'opacity=".8"') : '')
        + scatter(6, 34, chunks, 100, 94, 0.9) + (chunks.length ? '' : R(88, 80, 24, 20, '#fbe9a4', 3)) + dust(14, 42, 100, 94) + crown(20, 0.95, 100, 92)
    }
    case 'cookies': {
      const n = pick([3, 4, 5]), chip = /white choc/i.test(about) || batter === '#5b3420' ? '#fffaf0' : sprinkles[0]?.color ?? '#4a2a18'
      const plainOnes = !sprinkles.length && !/chip|chocolate/i.test(about)
      return onPlate(batter) + many(n, (i) => { const a = i * (6.28 / n) + 0.6, r = n === 3 ? 34 : 38, x = 100 + r * Math.cos(a), y = 100 + r * Math.sin(a), s = [0, 0, 0, 34, 30, 27][n]; return C(x + 2, y + 4, s, '#0002') + cookie(x, y, s, batter, plainOnes ? '#00000022' : chip) + (chunks[0] ? put(chunks[0].draw(), x, y, rnd(360), 0.8) : '') })
    }
    case 'bars': return onPlate(batter) + many(4, (i) => { const x = 56 + (i % 2) * 47, y = 58 + Math.floor(i / 2) * 45; return R(x, y + 6, 40, 38, '#8a5426', 3) + R(x, y, 40, 36, batter, 3) + (/cheesecake|lemon|frost|cream/i.test(about) ? R(x, y, 40, 30, cream, 3) : L(`M${x + 6} ${y + 9}L${x + 20} ${y + 13}L${x + 32} ${y + 7}`, '#ffffff45', 2.5)) + scatter(2, 9, chunks, x + 20, y + 17, 0.62) + dust(6, 14, x + 20, y + 17, 0.75) })
    case 'muffins': return onPlate(batter) + [[68, 76], [134, 82], [96, 134]].map(([x, y]) => { const paper = pick(['#c8432f', '#3a5f8f', '#d9b24a', '#fbf5e4']); return many(18, (i) => C(x + 30 * Math.cos(i * 0.349), y + 30 * Math.sin(i * 0.349), 6, paper)) + C(x, y, 28, batter) + (/cupcake|frost/i.test(about) ? C(x, y, 24, cream) + L(`M${x - 14} ${y + 4}C${x - 12} ${y - 18} ${x + 18} ${y - 14} ${x + 12} ${y + 6}C${x + 6} ${y + 16} ${x - 8} ${y + 8} ${x} ${y}`, '#0000001c', 5) : E(x - 8, y - 9, 11, 7, '#ffffff35', -30)) + scatter(4, 17, chunks, x, y, 0.6) + dust(8, 20, x, y, 0.8) }).join('')
    case 'cup': {
      const layer = colors[0] ?? cream, body = /choco|cocoa/i.test(about) ? '#5b3420' : cream === '#fff6e4' ? '#f3e0b4' : cream
      return E(100, 186, 42, 8, '#d8cdb4') + P('M44 56L156 56L143 148C139 170 122 178 100 178C78 178 61 170 57 148Z', body) + P('M48 86L152 86L148 112Q124 122 100 112Q76 102 52 112Z', layer, 'opacity=".9"') + E(100, 56, 56, 17, body === '#5b3420' ? '#74452b' : '#fffaf0') + E(100, 54, 34, 15, '#fffaf0') + E(98, 45, 23, 11, '#fffaf0') + L('M82 50C94 42 108 46 116 40', '#e6d9bf', 3)
        + G(scatter(5, 26, chunks, 100, 0, 0.8), 'translate(0 44) scale(1 .7)') + G(dust(12, 34, 100, 0, 0.9), 'translate(0 50) scale(1 .5)') + tops.slice(0, 1).map((p) => put(p.draw(), 128, 36, 14, 0.95)).join('') + L('M58 80L68 150', '#ffffff80', 6)
    }
    case 'pie': {
      const filling = isBaked ? match(about, [[/blueberr|blackberr/i, '#4f3f78'], [/cherr|raspberr|strawberr|cranberr/i, '#b5324a'], [/pumpkin|sweet potato/i, '#cf7a2c'], [/chocolate/i, '#5b3420'], [/lemon|custard|egg tart/i, '#f3cd55'], [/lime|matcha|pistachio/i, '#c3cf7c'], [/pecan|walnut/i, '#a8662c']], '#e3ab52') : '#f0cb6c'
      const strips = isBaked && !/pumpkin|lemon|lime|chocolate|custard|pecan|tart/i.test(title)
      return C(100, 100, 92, '#b9743a') + many(30, (i) => C(100 + 84 * Math.cos(i * 0.2094), 100 + 84 * Math.sin(i * 0.2094), 9.5, i % 2 ? '#dda257' : '#e8b56c')) + C(100, 100, 74, '#a8662c') + C(100, 100, 71, filling)
        + (strips ? dots(16, 60, (x, y) => C(x, y, 8, '#ffffff22')) + G(many(5, (i) => { const at = -48 + i * 24, h = Math.sqrt(70 * 70 - at * at); return R(at - 7, -h, 14, h * 2, '#e8b56c', 3) + L(`M${at + 6} ${-h + 4}L${at + 6} ${h - 4}`, '#b9743a', 2) }) + many(5, (i) => { const at = -48 + i * 24, w = Math.sqrt(70 * 70 - at * at); return R(-w, at - 7, w * 2, 14, '#f0c480', 3) + L(`M${-w + 4} ${at + 6}L${w - 4} ${at + 6}`, '#b9743a', 2) }), 'translate(100 100) rotate(20)')
          : scatter(12, 54, chunks, 100, 100, 0.95) + dust(26, 60) + crown(22) + (chunks.length ? '' : many(8, (i) => put(swirl('#fffaf0', '#e6d9bf'), 100 + 54 * Math.cos(i * 0.785), 100 + 54 * Math.sin(i * 0.785), 0, 0.6))))
    }
    case 'cake': {
      const icing = /carrot|red velvet|cheesecake|cream cheese/i.test(about) ? '#fff6e4' : cream
      if (rnd() > 0.5) return onPlate(icing) + C(100, 104, 64, '#0002') + C(100, 100, 63, batter) + C(100, 98, 61, icing) + many(14, (i) => put(C(0, 0, 8, icing === '#fff6e4' ? '#fffdf6' : icing) + C(-1.5, -2, 3.5, '#ffffff70') + L('M-6 4Q0 9 6 4', '#0002', 1.6), 100 + 51 * Math.cos(i * 0.4488), 98 + 51 * Math.sin(i * 0.4488))) + scatter(7, 32, chunks, 100, 98, 0.95) + dust(18, 38, 100, 98) + crown(16, 1, 100, 98) + (found.length ? '' : put(ball('#c8302c', '#f3a097', 9), 100, 98))
      return onPlate(batter) + P('M36 116L128 54L166 92L166 122L78 164L36 146Z', batter) + P('M36 116L128 54L166 92L78 134Z', icing) + P('M36 128L78 147L166 105L166 111L78 154L36 135Z', icing) + L('M78 134L78 162', '#0002', 2) + dots(12, 28, (x, y) => C(x - 8, y + 44 - (x - 72) * 0.42, 1.8, '#0000002a'), 80, 98) + put(chunks[0]?.draw() ?? swirl('#fffdf6', '#e6d9bf'), 122, 78, -10, 1.15) + scatter(3, 20, chunks.slice(0, 2), 86, 102, 0.7) + dust(10, 28, 100, 98, 0.8) + (tops[0] ? put(tops[0].draw(), 140, 94, 20, 0.7) : '')
    }
    case 'balls': {
      const isSavory = /meat|falafel|arancini|fritter|crab|fish|croquette|chicken|pork|cheese/i.test(title), color = isSavory ? '#9a5a2c' : batter === '#d79a52' ? '#a8713c' : batter
      return onPlate(color, isSavory && /tomato|marinara|sauce/i.test(about) ? '#c8492c' : undefined) + dots(8, 46, (x, y, i) => C(x + 2, y + 4, 19, '#0002') + C(x, y, 19, color) + E(x - 6, y - 7, 7, 4.5, '#ffffff40', -30) + (isSavory ? bitsOn(x, y) : i % 3 ? dust(9, 13, x, y, 0.7) : L(`M${x - 12} ${y - 4}L${x + 11} ${y - 8}M${x - 13} ${y + 5}L${x + 13} ${y + 1}`, '#fbeede', 2.6))) + (isSavory ? dust(16, 60) + crown(46, 0.9) : '')
    }
    case 'pizza': {
      const sauce = /pesto/i.test(about) ? '#93ad55' : /white|alfredo|ricotta/i.test(title) ? '#f7ecd0' : '#c8432c'
      return C(100, 100, 92, '#b9743a') + C(100, 99, 90, '#e0a95a') + dots(16, 88, (x, y) => E(x, y, 6, 4, '#a8662c55', rnd(180))) + C(100, 100, 76, sauce) + dots(18, 64, (x, y) => E(x, y, rnd(10, 18), rnd(8, 13), rnd() > 0.5 ? '#f7dc94' : '#fbeabb', rnd(180))) + scatter(13, 60, chunks) + dust(24, 64) + crown(20) + (found.length ? '' : many(5, (i) => leaf(100 + 38 * Math.cos(i * 1.256), 100 + 38 * Math.sin(i * 1.256), 15, 30, i * 72, '#3f7f38', '#24512b'))) + L('M100 12L100 188M24 56L176 144', '#00000030', 2.5)
    }
    case 'tacos': {
      const shell = /corn|hard/i.test(about) ? '#eebb55' : '#f0d9a4', fill = chunks.length ? chunks : [compiled.find((p) => p.color === '#7c3a24')!]
      return onPlate(shell) + many(3, (i) => put(P('M-52 14A52 46 0 0 1 52 14Z', '#c98f3c') + many(9, (j) => put(fill[j % fill.length].draw(), -40 + j * 10, -9 - 20 * Math.sin(((j + 0.5) / 9) * 3.14), rnd(360), 0.62)) + put(dust(8, 26, 0, 0, 0.7), 0, -22) + P('M-52 18A52 40 0 0 1 52 18Q0 26 -52 18Z', shell) + many(5, () => E(rnd(-34, 34), rnd(-6, 12), 4, 2.4, '#c98f3c80')), 100, 72 + i * 32, -8, 0.98)) + tops.slice(0, 2).map((p, i) => put(p.draw(), i ? 46 : 154, i ? 66 : 142, rnd(-30, 30), 0.85)).join('')
    }
    case 'stack': {
      const isBun = /burger|slider|bagel/i.test(title), bread = '#d9963f'
      const fills = [...(isBun ? ['#5b2a1a'] : []), ...colors.filter((c) => !isBun || c !== '#7c3a24')].slice(0, 4)
      if (!fills.length) fills.push('#f0b84a', '#94c558', '#d23f28')
      const step = 15, top = 92 - (fills.length * step) / 2
      return E(100, top + 34 + fills.length * step, 86, 11, '#d8cdb4') + R(28, top + 7 + fills.length * step, 144, 26, bread, isBun ? 13 : 5) + R(34, top + 7 + fills.length * step, 132, 9, '#f3d9a0', 4)
        + fills.map((c, i) => { const y = top + 10 + i * step; return /^#(94c558|3f7f38|4d8f3d|5b9a44)$/.test(c) ? P(`M20 ${y + 4}${many(8, (j) => `Q${30 + j * 20} ${y + (j % 2 ? 0 : 24)} ${40 + j * 20} ${y + 6}`)}L176 ${y}L22 ${y}Z`, c) : c === '#5b2a1a' ? R(26, y - 2, 148, 20, c, 9) + dots(14, 60, (x, b) => C(x, y + 8 + (b - 100) * 0.1, 2.4, '#8a4a30')) : c === '#f0b84a' ? P(`M24 ${y}L176 ${y}L150 ${y + 20}L128 ${y + 6}L24 ${y + 8}Z`, c) : R(28, y, 144, 13, c, 6) + L(`M38 ${y + 4}L${rnd(80, 130)} ${y + 4}`, '#ffffff50', 3) }).join('')
        + (isBun ? P(`M26 ${top + 12}C24 ${top - 48} 176 ${top - 48} 174 ${top + 12}Q100 ${top + 20} 26 ${top + 12}Z`, bread) + many(14, () => E(rnd(52, 148), top - rnd(6, 24), 3.6, 2.2, '#fbeccb', rnd(180))) + L(`M46 ${top - 8}C54 ${top - 24} 70 ${top - 30} 86 ${top - 32}`, '#ffffff60', 5) : R(26, top - 14, 148, 27, bread, 6) + R(32, top - 9, 136, 17, '#f3d9a0', 5) + many(9, () => C(rnd(40, 160), top - rnd(-4, 5), 1.8, '#c98f3c')))
    }
    case 'toast': return onPlate('#d9963f') + many(2, (i) => put(P('M-34 34L-34 -8C-50 -30 -26 -44 0 -42C26 -44 50 -30 34 -8L34 34C34 40 -34 40 -34 34Z', '#b9743a') + P('M-29 31L-29 -9C-42 -27 -22 -38 0 -37C22 -38 42 -27 29 -9L29 31Z', '#f0cd8c') + (found.length ? P('M-24 26L-24 -9C-34 -23 -18 -32 0 -31C18 -32 34 -23 24 -9L24 26Q0 32 -24 26Z', colors[0], 'opacity=".55"') : R(-10, -14, 20, 18, '#fbe9a4', 3)) + scatter(6, 22, chunks, 0, 0, 0.75) + put(dust(8, 22, 0, 0, 0.8), 0, 0) + (tops[i] ?? tops[0] ? put((tops[i] ?? tops[0]).draw(), 2, -2, rnd(-20, 20), 1) : ''), i ? 134 : 66, i ? 108 : 94, i ? 12 : -10, 0.92))
    case 'sushi': return onPlate('#2f3a2c', '#e6ddc6') + dots(7, 50, (x, y, i) => { const middle = colors.length ? colors : ['#ee8a5c', '#bfd16a', '#f3e0c4']; return C(x + 2, y + 4, 20, '#0002') + C(x, y, 20, '#2f3a2c') + C(x, y, 17, '#fffaf0') + dots(10, 15, (a, b) => E(a, b, 2.6, 1.4, '#e6dcc4', rnd(180)), x, y) + many(Math.min(3, middle.length), (j) => R(x - 7 + (j % 2) * 7, y - 7 + Math.floor(j / 2) * 7, 7.5, 7.5, middle[(i + j) % middle.length], 2)) }) + crown(4, 0.6)
    case 'rolls': {
      const wrap = /burrito|wrap|enchilada|taquito/i.test(title) ? '#ecd3a0' : /summer|rice paper|fresh/i.test(title) ? '#f7f1e2' : '#d9963f', inside = colors.length ? colors : ['#94c558', '#e67a2a', '#7c3a24']
      const isClear = wrap === '#f7f1e2'
      return onPlate(wrap, isClear ? '#a9c0cf' : undefined) + many(3, (i) => put(R(-58, -17, 110, 34, wrap, 15) + (isClear ? many(4, (j) => L(`M${-46 + rnd(12)} ${-9 + j * 6}L${20 + rnd(14)} ${-9 + j * 6}`, inside[(i + j) % inside.length], 5, 'opacity=".6"')) : '') + L('M-48 -8L34 -10', '#ffffff70', 4) + many(4, () => E(rnd(-46, 26), rnd(-8, 10), 5, 3, '#00000016')) + E(48, 0, 11, 17, wrap) + E(49, 0, 8.5, 14, '#fbf3df') + many(5, (j) => C(49 + rnd(-4, 4), -9 + j * 4.5, 3.6, inside[(i + j) % inside.length])), 98, 66 + i * 36, -14)) + dust(12, 60) + crown(52, 0.8)
    }
    case 'dumplings': {
      const isRound = /\bbao|\bbun|mochi/i.test(title), dough = /mochi/i.test(title) ? cream : /samosa|empanada|fried/i.test(title) ? '#dba04e' : '#fbf1da'
      return onPlate(dough, '#b9c79a') + (isRound ? many(4, (i) => { const x = [70, 130, 74, 132][i], y = [72, 74, 130, 128][i]; return C(x + 2, y + 5, 28, '#0002') + C(x, y, 28, dough) + many(8, (j) => G(L('M0 -5Q3 -13 0 -20', '#0000001f', 2.6), `translate(${x} ${y}) rotate(${j * 45})`)) + C(x, y, 4.5, colors[0] ?? '#d9a262') })
        : dots(6, 48, (x, y, i) => put(P('M-27 9C-25 -20 25 -20 27 9C16 17 -16 17 -27 9Z', '#0002') + P('M-27 6C-25 -23 25 -23 27 6C16 14 -16 14 -27 6Z', dough) + P('M-20 7C-10 12 10 12 20 7C12 15 -12 15 -20 7Z', '#cf9048') + many(6, (j) => L(`M${-17 + j * 7} ${-9 - 5 * Math.sin((j / 5) * 3.14)}L${-14 + j * 6} -3`, '#d9c08c', 2.4)), x, y, i * 60 + 90, 0.95)) + C(100, 100, 17, '#fbf5e4') + C(100, 100, 13, '#5b2a16')) + dust(16, 58, 100, 100, 0.9)
    }
    case 'loaf': return P('M18 122C14 82 46 58 100 56C156 56 190 82 184 122L177 160C175 170 169 173 158 173L44 173C33 173 27 170 25 160Z', '#8a5426') + P('M24 116C24 80 56 64 100 63C146 64 178 80 178 116C152 104 128 122 100 112C72 124 48 104 24 116Z', batter) + L('M64 76C73 87 70 98 62 107M100 70C109 81 107 94 98 105M136 76C145 87 142 98 134 106', '#fbe3b4', 7) + G(scatter(8, 56, chunks, 100, 0, 0.7), 'translate(0 90) scale(1 .4)') + G(dust(26, 62, 100, 0), 'translate(0 92) scale(1 .45)') + L('M34 130L40 158', '#ffffff40', 5)
    case 'porridge': {
      const base = /chia|acai|smoothie/i.test(title) ? drinkOf(about) : creamOf(title) === '#fff6e4' ? '#ecdcba' : creamOf(title)
      return inBowl(base) + dots(60, 66, (x, y, i) => E(x, y, 6.5, 4.2, i % 2 ? '#0000000e' : '#ffffff70', rnd(180))) + (chunks.length > 1 ? corners() : scatter(8, 44, chunks)) + dust(24, 56) + crown(18) + shine()
    }
    case 'skewers': return onPlate(colors[0] ?? '#7c3a24') + many(3, (i) => { const y = 66 + i * 34, on = chunks.length ? chunks : [compiled.find((p) => p.color === '#d9a262')!]; return put(L('M-92 0L78 0', '#b9824a', 4) + many(6, (j) => put(on[(i + j) % on.length].draw(), -58 + j * 23, 0, rnd(-15, 15), 1)), 104, y, -10) }) + dust(16, 58) + crown(54, 0.9)
    case 'tray': return R(0, 78, 200, 34, '#c8432f', 12) + R(12, 26, 176, 148, rimFor(broth), 16) + R(24, 38, 152, 124, '#0003', 10) + R(26, 41, 148, 119, broth, 9) + many(20, (i) => E(44 + (i % 5) * 28, 58 + Math.floor(i / 5) * 28, rnd(11, 18), rnd(8, 12), i % 3 ? '#f3cd6c' : '#fbe6ae', rnd(180))) + many(9, () => E(rnd(40, 160), rnd(54, 148), 8, 5, '#b5662a80', rnd(180))) + many(chunks.length ? 10 : 0, (i) => put(chunks[i % chunks.length].draw(), 46 + (i % 5) * 27, 74 + Math.floor(i / 5) * 48, rnd(360), 0.85)) + dust(26, 58) + crown(20, 1)
    case 'salad': return inBowl(/pasta|potato|egg|fruit|bean|chickpea|quinoa/i.test(title) ? '#f3e7c8' : '#6b9f42') + (/pasta|potato|egg|fruit|bean|chickpea|quinoa/i.test(title) ? '' : dots(22, 60, (x, y, i) => put(P('M0 14C-22 6 -20 -16 -4 -20C14 -22 24 -4 0 14Z', ['#86b652', '#a9cf6c', '#4c8a3a', '#c3df8d'][i % 4]) + L('M0 10L-1 -10', '#ffffff50', 2), x, y, rnd(360), 1.15))) + mixed(13, 56) + dust(26, 60) + crown(24)
    case 'soup': return inBowl(broth) + dots(12, 64, (x, y) => C(x, y, rnd(2, 6), '#ffffff38')) + (/tang ?yuan/i.test(title) ? dots(8, 46, (x, y, i) => C(x + 2, y + 3, 16, '#0002') + put(ball(i % 2 ? '#f7dfe0' : '#fffaf0', '#fff', 16), x, y)) : '') + (/noodle|ramen|pho\b|laksa|udon/i.test(about) ? G(strands(26, '#f7e3a4', '#e3c06c', 58), 'translate(4 4)') : '') + (chunks.length > 2 && rnd() > 0.5 ? corners() : scatter(chunks.length ? 9 : 0, 50)) + dust(26, 58) + crown(26) + (tops.length ? '' : L('M66 118C84 104 112 134 136 110', '#fffaf0', 5, 'opacity=".8"')) + shine()
    case 'stew': {
      const hasRice = /\brice\b(?! vinegar| wine)/i.test(about)
      const sauce = brothOf(title, about.replace(/coconut milk|cream/gi, ''))
      return inBowl(sauce) + dots(10, 60, (x, y) => E(x, y, rnd(8, 16), rnd(5, 9), '#00000012', rnd(180))) + scatter(chunks.length ? 13 : 0, 52) + (chunks.length ? '' : bits(16, 52, ['#e98a3a', '#7c2a1c', '#f3c95a'], 18)) + dust(26, 58) + (hasRice ? P('M32 128C52 96 88 158 124 168C92 184 46 168 32 128Z', '#fffaf0') + dots(22, 22, (x, y) => E(x, y, 4, 2.2, '#e0d4b8', rnd(180)), 70, 148) : '') + crown(22) + (/coconut|cream|yogh?urt/i.test(about) ? L('M62 84C80 70 96 96 116 78C124 72 132 76 136 82', '#fffaf0', 4, 'opacity=".85"') : '') + shine()
    }
    case 'noodles': return inBowl(/soy|peanut|sesame/i.test(about) ? '#b9783a' : broth) + strands(48, /soba|buckwheat/i.test(about) ? '#b99a78' : '#f3d78c', /soba|buckwheat/i.test(about) ? '#94745a' : '#dcb050') + mixed(8, 48) + dust(28, 56) + crown(26)
    case 'pasta': {
      const isShort = /penne|rigatoni|macaroni|mac |ziti|gnocchi|orzo|shell|fusilli|ravioli|tortellini/i.test(about), color = /tomato|marinara|bolognese/i.test(about) ? ['#eebf62', '#e0954a'] : /pesto|spinach/i.test(about) ? ['#d9d27c', '#b9bf5c'] : ['#f3d78c', '#dfb558']
      return onPlate('#f0cf7c') + C(100, 100, 58, broth, 'opacity=".75"') + (isShort ? dots(34, 52, (x, y, i) => put(/ravioli/i.test(about) ? R(-13, -13, 26, 26, color[i % 2], 4) + R(-8, -8, 16, 16, '#fbecb4', 4) : /gnocchi/i.test(about) ? E(0, 0, 11, 8, color[i % 2]) + L('M-4 -5L-4 5M1 -6L1 6M6 -4L6 4', '#0000001c', 1.8) : R(-11, -5, 22, 10, color[i % 2], 5) + E(10, 0, 2.5, 4, '#a8752c'), x, y, rnd(360), 1)) : strands(46, color[0], color[1], 54)) + scatter(9, 42, chunks, 100, 100, 0.9) + dust(22, 46) + crown(16)
    }
    case 'rice': {
      const grain = /saffron|paella|turmeric|curry|biryani/i.test(about) ? '#f0c04c' : /fried|soy|brown|jambalaya/i.test(title) ? '#e0b878' : /risotto/i.test(title) ? brothOf(about) : '#fbf6ea'
      return (/paella|fried|jambalaya/i.test(title) && rnd() > 0.4 ? inPan(grain) : inBowl(grain)) + dots(80, 67, (x, y, i) => E(x - 2, y, 5, 2.6, i % 2 ? '#00000014' : '#ffffff8c', rnd(180))) + (/bowl|bibimbap|poke|don/i.test(title) && chunks.length > 1 ? corners() : mixed(12, 54)) + dust(26, 56) + crown(16)
    }
    case 'eggs': {
      if (/shakshuka/i.test(title)) return inPan('#c8432c') + scatter(8, 56, chunks, 92, 100, 0.8) + many(3, (i) => fried(92 + 32 * Math.cos(i * 2.1), 100 + 32 * Math.sin(i * 2.1), 0.66)) + dust(18, 56, 92) + (tops.find((p) => p.color === '#4d8f3d') ? put(herb(), 92, 100) : '')
      if (/frittata|española|quiche/i.test(title)) return inPan('#f3cf62') + scatter(12, 56, chunks, 92, 100, 0.9) + dust(24, 60, 92)
      if (/steamed|custard/i.test(title)) return inBowl('#f3cf62') + E(82, 78, 34, 16, '#fae39a', -24) + P('M64 116C84 104 120 134 142 112C138 140 84 148 64 116Z', '#7a4a20', 'opacity=".75"') + scatter(4, 34, chunks.filter((p) => p.color !== '#f6c94a'), 100, 100, 0.8) + (sprinkles.length ? dust(16, 44) : dots(12, 38, (x, y) => C(x, y, 4.4, '#5b9a44'))) + shine()
      const extras = chunks.filter((p) => p.color !== '#f6c94a'), green = tops.filter((p) => p.color !== '#f6c94a')
      if (/omelet|scramble|tomato|stir/i.test(title)) return onPlate('#f6c94a') + (/omelet/i.test(title) ? P('M38 112C44 62 150 48 164 100C140 140 66 152 38 112Z', '#d9a030') + scatter(6, 34, extras, 104, 116, 0.8) + P('M38 106C44 56 150 42 164 94C130 108 78 122 38 106Z', '#f6cf58') + L('M58 92C80 70 112 62 138 72', '#fdeaa4', 5) : dots(18, 48, (x, y, i) => put(P('M-16 0q6 -18 20 -11q15 2 11 15q-6 14 -20 11q-14 -2 -11 -15Z', i % 2 ? '#f6c94a' : '#fbdc7c'), x, y, rnd(360))) + scatter(7, 46, extras, 100, 100, 0.85)) + dust(18, 56) + green.map((p) => put(p.draw(), 66, 134, -20)).join('')
      return onPlate('#fffaf0') + scatter(8, 52, extras, 100, 100, 0.95) + fried(78, 88, 0.9) + fried(126, 116, 0.86) + dust(18, 56) + green.map((p, i) => put(p.draw(), i ? 60 : 140, i ? 134 : 66, 20, 0.95)).join('')
    }
    case 'dip': {
      const color = match(title + ' ' + ingredients.slice(0, 3).join(' '), [[/pesto|guac|avocado|chimichurri|green|verde|basil|cilantro/i, '#86a848'], [/chocolate|fudge/i, '#5b3420'], [/hummus|tahini|peanut|chickpea|caramel/i, '#e0bb7c'], [/tomato|salsa|chil[li]|marinara|pepper|sriracha/i, '#c8432c'], [/berr|jam|cherr|cranberr/i, '#a8324a'], [/mango|cheese|mustard|curry/i, '#efb13e'], [/soy|teriyaki|bbq|hoisin|gravy|mushroom/i, '#6b3a1e']], '#f7ecd2')
      return inBowl(color) + L('M52 96C62 52 132 48 148 92C152 130 104 150 80 126C64 106 98 80 118 100', '#ffffff48', 11) + L('M60 104C68 66 126 60 138 94', '#00000014', 6) + scatter(5, 34, chunks, 100, 104, 0.7) + dust(24, 54) + crown(24) + shine()
    }
    case 'main': {
      const sides = chunks.filter((p) => !/^#(ee8a5c|f3e0c4|7c3a24|d9a262)$/.test(p.color)), under = sides.length ? dots(9, 27, (x, y, i) => put(sides[i % sides.length].draw(), x, y, rnd(360), 0.9), 74, 72) : /\brice\b/i.test(about) ? C(72, 74, 33, '#fffaf0') + dots(26, 30, (x, y) => E(x, y, 4, 2.2, '#e0d4b8', rnd(180)), 72, 74) : ''
      const meat = /salmon|trout/i.test(about) ? P('M-54 14C-50 -20 24 -34 56 -14C60 6 20 26 -20 28C-42 28 -52 24 -54 14Z', '#c8683c') + P('M-50 8C-44 -20 24 -32 52 -14C54 0 18 18 -20 20C-40 20 -50 18 -50 8Z', '#f09a6c') + L('M-26 -12C-16 0 -16 8 -24 18M-6 -20C6 -6 6 6 -4 17M16 -24C28 -10 28 0 18 11M34 -24C44 -12 44 -6 36 3', '#fbd0b0', 3.4)
        : /\bcod\b|\bfish\b|halibut|tilapia|snapper|bass|tuna/i.test(about) ? P('M-54 14C-50 -20 24 -34 56 -14C60 6 20 26 -20 28C-42 28 -52 24 -54 14Z', '#b9743a') + P('M-49 7C-44 -20 24 -31 51 -14C52 0 18 17 -20 19C-40 19 -49 17 -49 7Z', '#ecc080') + L('M-24 -10C-16 0 -16 6 -22 16M2 -18C12 -6 12 4 4 14M26 -22C36 -10 36 -4 28 5', '#fbeed0', 3.6)
          : /chicken|turkey|duck/i.test(about) ? P('M-46 6C-46 -34 6 -38 26 -14C34 -4 40 2 52 8L60 2C68 2 70 10 64 14C68 20 62 27 55 22L44 20C24 34 -44 42 -46 6Z', '#a8602a') + P('M-40 2C-38 -28 4 -31 20 -12C28 0 32 6 40 12C16 26 -38 30 -40 2Z', '#d08a42') + L('M-26 -8C-18 -20 -4 -22 6 -16', '#f3cf94', 5) + P('M50 9L60 4C66 4 68 10 63 13C66 19 61 24 55 20L47 17Z', '#fbf1da')
            : P('M-52 6C-50 -30 26 -40 52 -14C62 10 30 32 -12 30C-40 30 -52 24 -52 6Z', '#4f2416') + P('M-46 2C-42 -26 24 -34 46 -13C52 6 26 24 -12 23C-36 23 -46 18 -46 2Z', '#7c3f28') + L('M-30 -14L-14 16M-8 -22L10 14M16 -24L32 6', '#3a1a10', 5) + E(-28, 8, 8, 5, '#f0d9b8', 30)
      return onPlate('#b9743a') + under + put(meat, 108, 116, -10, 0.98) + dust(18, 40, 108, 112) + tops.map((p, i) => put(p.draw(), i ? 150 : 142, i ? 146 : 66, rnd(-25, 25), 1)).join('') + (found.length > 1 ? '' : leaf(142, 68, 16, 40, 50, '#5b9a44', '#2f6b32') + leaf(130, 60, 16, 38, 10, '#3f7a35', '#24512b'))
    }
    default: {
      const food = chunks.length ? scatter(17, 52) : found.length ? '' : frond(82, 108, 34, -30, '#2f6b32', '#1c4a25') + frond(120, 104, 36, 28, '#4d8f3d', '#2a6030') + frond(100, 88, 36, 0, '#5d9e45', '#2f6b32')
      const sauce = /soy|sauce|tomato|curry|cream/i.test(about) ? C(100, 100, 60, /soy/i.test(about) ? '#c98f4c' : broth, 'opacity=".7"') : ''
      return onPlate(colors[0] ?? '#4d8f3d', colors.length === 1 && !isFar(colors[0], '#f7f1e2') ? '#b9c79a' : undefined) + sauce + food + dust(28, 54) + crown(20)
    }
  }
}
const bitsOn = (x: number, y: number) => many(6, () => C(x + rnd(-11, 11), y + rnd(-11, 11), 2, pick(['#6b3a1a', '#c98a4c', '#5b9a44'])))
