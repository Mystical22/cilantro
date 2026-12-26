import type { Line } from './scan'

/** Words that turn up in recipes. Pairs matter: "peanut latter" can only be one thing. */
const known = `peanut butter,almond butter,maple syrup,olive oil,sesame oil,vegetable oil,coconut oil,coconut milk,coconut sugar,soy sauce,
fish sauce,oyster sauce,hot sauce,tomato paste,tomato sauce,brown sugar,powdered sugar,baking powder,baking soda,vanilla extract,cream cheese,
cottage cheese,greek yogurt,sour cream,heavy cream,rice vinegar,apple cider vinegar,lemon juice,lime juice,orange juice,sweet potato,bell pepper,
black pepper,chili powder,chili flakes,curry powder,garlic powder,onion powder,cocoa powder,protein powder,chocolate chips,chia seeds,sesame seeds,
green onion,red onion,bok choy,ground beef,ground pork,bread flour,all purpose flour,corn starch,rolled oats,almond flour,almond milk,oat milk,
chickpeas,chickpea,chocolate,cinnamon,cilantro,parsley,basil,oregano,thyme,rosemary,paprika,turmeric,cumin,nutmeg,ginger,garlic,onion,onions,
scallions,shallot,tomato,tomatoes,potato,potatoes,carrot,carrots,celery,cucumber,zucchini,broccoli,cauliflower,cabbage,spinach,lettuce,mushroom,
mushrooms,eggplant,pumpkin,squash,avocado,jalapeno,pepper,peppers,edamame,lentils,beans,quinoa,noodles,pasta,spaghetti,bread,tortilla,tortillas,
flour,sugar,honey,butter,yogurt,cheese,parmesan,mozzarella,cheddar,feta,cream,milk,eggs,chicken,turkey,beef,pork,bacon,sausage,salmon,shrimp,tuna,
tofu,tempeh,kimchi,miso,matcha,tahini,hummus,sriracha,gochujang,mayonnaise,mustard,ketchup,vinegar,vanilla,cocoa,oats,granola,almonds,walnuts,
pecans,cashews,pistachios,peanuts,raisins,dates,apple,apples,banana,bananas,berries,blueberries,strawberries,raspberries,lemon,lime,orange,mango,
pineapple,peach,coconut,water,broth,stock,salt,rice,cups,tablespoon,tablespoons,teaspoon,teaspoons,pinch,handful,cloves,slices,ounces,grams,pound,
recipe,recipes,special,ingredients,instructions,directions,steps,serves,servings,minutes,hours,degrees,preheat,oven,bake,boil,simmer,fry,roast,
grill,steam,blend,whisk,stir,mix,combine,chop,slice,mince,drain,rinse,melt,chill,freeze,serve,spread,sprinkle,season,taste,until,golden,smooth,
crispy,tender,then,with,and,for,the,into,over,medium,heat,high,large,small,bowl,pan,cookies,cake,brownies,muffins,pancakes,salad,soup,stew,curry,
pudding,smoothie,sandwich,dip,bites,bars,balls`.split(',').map((w) => w.replace(/\s+/g, ' ').trim())
const knownWords = new Set(known.flatMap((k) => k.split(' ')))

/** Shapes that look alike in handwriting cost less to swap. */
const alike = ['iu', 'il', 'it', 'ce', 'co', 'oa', 'au', 'ae', 'nu', 'nr', 'rv', 'vu', 'tv', 'ft', 'hb', 'hn', 'lb', 'gy', 'yj', 'sj', 'mn', 'eo', 'od', 'db', 'pn']
const swap = (a: string, b: string) => a === b ? 0 : alike.includes(a + b) || alike.includes(b + a) ? 0.5 : 1

/** How different two words look, in letters. A "k" is often read as "le" or "lc". */
function apart(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i && j ? 0 : i + j)))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + swap(a[i - 1], b[j - 1]))
    if (i > 1 && b[j - 1] === 'k' && /^l[ec]$/.test(a.slice(i - 2, i))) d[i][j] = Math.min(d[i][j], d[i - 2][j - 1] + 0.5)
  }
  return d[a.length][b.length]
}

/** The recipe word this was probably meant to be, or nothing if it's a toss-up. */
function nearest(said: string): string | null {
  const plain = said.toLowerCase(), long = plain.length
  if (long < 4 || /\d/.test(plain)) return null
  let best = '', least = Infinity, next = Infinity
  for (const word of known) {
    if (Math.abs(word.length - long) > 3 || word.split(' ').length !== plain.split(' ').length) continue
    const far = apart(plain, word)
    if (far < least) { next = least; least = far; best = word } else if (far < next) next = far
  }
  return least <= long * 0.28 && (least < next || !least) ? best : null
}

const isKnown = (word: string) => knownWords.has(word.toLowerCase().replace(/[^a-z]/gi, ''))
const likeBefore = (word: string, before: string) => (/^[A-Z][a-z]/.test(before) ? word[0].toUpperCase() + word.slice(1) : word)

/** Fixes words that are nearly a recipe word. Amounts, and words it was sure of, are left alone. */
export function fixWords(words: { text: string; sureness: number }[]): string {
  const out: string[] = []
  for (let i = 0; i < words.length; i++) {
    const { text, sureness } = words[i], after = words[i + 1]
    if (after && !(isKnown(text) && isKnown(after.text) && known.includes(`${text} ${after.text}`.toLowerCase()))) {
      const pair = nearest(`${text} ${after.text}`)
      if (pair && Math.min(sureness, after.sureness) < 90) { out.push(likeBefore(pair, text)); i++; continue }
    }
    const [, open, middle, close] = text.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u)!
    const word = sureness < 85 && !isKnown(middle) ? nearest(middle) : null
    out.push(word ? open + likeBefore(word, middle) + close : text)
  }
  return out.join(' ').replace(/\bthsp\b/gi, 'tbsp').replace(/(\d)(?=[a-z]{3,})/gi, '$1 ')
}

const letters = (text: string) => text.replace(/[^\p{L}]/gu, '').length

/** Handwriting leaves the reader unsure of nearly everything. */
export function looksHandwritten(lines: Line[]): boolean {
  const words = lines.flatMap((l) => l.words).filter((w) => letters(w.text) > 1)
  const all = words.reduce((n, w) => n + letters(w.text), 0)
  return all > 0 && words.reduce((n, w) => n + w.sureness * letters(w.text), 0) / all < 68
}

/** How believable a line is: recipe words, once fixed, count for more than how sure the reader was. */
function belief(line: Line): number {
  const words = line.words.filter((w) => /[\p{L}\p{N}]/u.test(w.text))
  const share = (n: number, all: number) => n / (all || 1)
  const sure = share(words.reduce((n, w) => n + w.text.length * w.sureness, 0), words.reduce((n, w) => n + w.text.length, 0))
  const fixed = fixWords(words).split(' ')
  return sure + 60 * share(fixed.filter(isKnown).join('').length, fixed.join('').length)
}

/** Takes several readings of the same page and keeps the best version of each line. */
export function bestLines(readings: Line[][]): string {
  const rows: Line[][] = []
  for (const line of readings.flat()) {
    if (!/[\p{L}\p{N}]/u.test(line.text)) continue
    const middle = (line.y0 + line.y1) / 2
    const row = rows.find((r) => r.some((l) => middle > l.y0 && middle < l.y1 && (l.y0 + l.y1) / 2 > line.y0 && (l.y0 + l.y1) / 2 < line.y1 && l.x0 < line.x1 && l.x1 > line.x0))
    if (row) row.push(line); else rows.push([line])
  }
  const lines = rows
    // Something only one reading saw is most likely a smudge.
    .filter((r) => r.length > 1 || belief(r[0]) > 70)
    .map((r) => r.reduce((a, b) => (belief(b) > belief(a) ? b : a)))
    .sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)
  // A dash can come out as nearly any mark. "T" only counts when other lines have dashes too.
  const mark = /^[^\p{L}\p{N}\s([|/½¼¾⅓⅔⅛]+/u
  const isList = rows.filter((r) => r.some((l) => mark.test(l.text))).length > 1
  return lines.map((l) => {
    const words = l.words.map(({ text, sureness }) => ({ text, sureness }))
    const dash = mark.test(words[0].text) || (isList && /^[TI]$/.test(words[0].text) && words.length > 1)
    if (dash) words[0].text = /^[TI]$/.test(words[0].text) ? '' : words[0].text.replace(mark, '')
    const left = words.filter((w) => w.text)
    // A lone stroke in front of a word is a 1, and a bracket stuck to one is a capital I.
    if (left.length > 1 && /^[|/lI[]$/.test(left[0].text)) left[0].text = '1'
    else if (left.length) left[0].text = left[0].text.replace(/^[[|](\p{L})/u, (_, next: string) => `I${next.toLowerCase()}`)
    const text = fixWords(left)
    return dash ? `• ${text}` : text
  }).join('\n')
}
