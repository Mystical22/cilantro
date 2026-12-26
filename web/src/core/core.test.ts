import { expect, test } from 'vitest'
import * as b from './book'
import { addDays, monthGrid, today } from './days'
import { findDish } from './cutout'
import { missing } from './pantry'
import { bannerDrawings, drawingOf, drawingOfDish } from './pictures'
import { kindOf, paintDish } from '../paint/dish'
import { fillWeek, planWeek } from './plan'
import { addToGroceries, keepUp, listPlanned, shopFor } from './groceries'
import { answer, opponent, startRanking } from './ranker'
import { newRecipe, shareText, webLink, videoIdIn } from './recipe'
import { aisleOf, dishesWith, goesWell, parseAmount, shoppingList } from './shopping'
import { scaleIngredient } from './scale'
import { findColumns, joinLines, type Line, type Word } from './scan'
import { sampleBook, withoutSamples } from '../samples'
import { tidy } from './tidy'

const bookOf = (...recipes: ReturnType<typeof newRecipe>[]) => recipes.reduce(b.saveRecipe, b.emptyBook())

test('ranker finds every position in few questions', () => {
  const ranked = Array.from({ length: 20 }, (_, i) => `r${i}`)
  for (let target = 0; target <= 20; target++) {
    let r = startRanking(ranked), questions = 0
    for (let o = opponent(r); o; o = opponent(r), questions++) r = answer(r, target <= ranked.indexOf(o))
    expect(r.low).toBe(target)
    expect(questions).toBeLessThanOrEqual(5)
  }
})

test('cooking moves a recipe from want to try to my recipes', () => {
  const ramen = newRecipe({ title: 'Ramen', shelf: 'wantToTry' })
  const book = b.markCooked(bookOf(ramen), ramen.id)
  expect(b.recipesOn(book, 'wantToTry')).toEqual([])
  expect(b.findRecipe(book, ramen.id)?.cookedOn.length).toBe(1)
})

test('ranked recipes come first', () => {
  const [a, c, d] = ['Apple pie', 'Bibimbap', 'Curry'].map((title) => newRecipe({ title }))
  let book = b.place(b.place(bookOf(a, c, d), c.id, 0), d.id, 0)
  expect(b.recipesOn(book, 'mine').map((r) => r.title)).toEqual(['Curry', 'Bibimbap', 'Apple pie'])
  book = b.place(book, d.id, 1)
  expect(b.rankOf(book, d.id)).toBe(2)
  book = b.saveRecipe(book, { ...d, shelf: 'wantToTry' })
  expect(b.rankOf(book, d.id)).toBe(null)
})

test('logging a meal counts as cooking, and deleting it undoes that', () => {
  const tacos = newRecipe({ title: 'Tacos', shelf: 'wantToTry' }), day = '2026-05-01'
  let book = b.addToPlan(bookOf(tacos), [{ day, slot: 'dinner', recipeId: tacos.id }])
  book = b.logMeal(book, { id: 'm', day, title: 'Tacos', recipeId: tacos.id, photo: null })
  expect(book.plan).toEqual([])
  expect(b.findRecipe(book, tacos.id)).toMatchObject({ shelf: 'mine', cookedOn: [day] })
  expect(b.deleteRecipe(book, tacos.id).meals[0].recipeId).toBe(null)
  expect(b.findRecipe(b.deleteMeal(book, 'm'), tacos.id)?.cookedOn).toEqual([])
})

test('only what is still planned is counted', () => {
  const r = newRecipe({ title: 'Ramen' }), day = '2026-05-10'
  const book = b.addToPlan(bookOf(r), [-2, 0, 3].map((n) => ({ day: addDays(day, n), slot: 'dinner' as const, recipeId: r.id })))
  expect(b.timesPlanned(book, r.id, day)).toBe(2)
  expect(b.nextPlanned(book, r.id, addDays(day, 1))?.day).toBe(addDays(day, 3))
})

test('backups survive a round trip and bad data is refused or cleaned', () => {
  const r = newRecipe({ title: 'Eggs', vibes: ['lunch'], minutes: 5 })
  const book = b.place(bookOf(r), r.id, 0)
  expect(b.readBook(JSON.parse(JSON.stringify(book)))).toEqual(book)
  expect(() => b.readBook({ hello: 1 })).toThrow()
  const odd = b.readBook({ recipes: [{ title: 'X', link: 'javascript:alert(1)', vibes: [null, { a: 1 }, ' '], minutes: 'soon' }, null], ranking: ['ghost'] })
  expect(odd.recipes[0]).toMatchObject({ link: '', vibes: [], minutes: null })
  expect(odd.ranking).toEqual([])
  expect(webLink('javascript:alert(1)')).toBe('')
})

test('pantry matches loose words', () => {
  const r = newRecipe({ ingredients: ['2 salmon fillets', '3 tomatoes', '1 tbsp soy sauce', 'pinch of salt', '200g rice'] })
  expect(missing(r, 'salmon, a few tomatoes and tomato sauce')).toEqual(['1 tbsp soy sauce', '200g rice'])
  expect(missing(r, '').length).toBe(4)
  expect(missing(newRecipe({ ingredients: ['1 bell pepper', 'black pepper', 'olive oil'] }), '')).toEqual(['1 bell pepper'])
  expect(missing(newRecipe({ ingredients: ['tuna/chicken salad', '1/2 cup milk'] }), 'tuna')).toEqual(['1/2 cup milk'])
})

test('amounts are read', () => {
  expect(parseAmount('1 1/2 cups of milk')).toEqual({ number: 1.5, unit: 'cup', name: 'milk' })
  expect(parseAmount('200g flour')).toEqual({ number: 200, unit: 'g', name: 'flour' })
  expect(parseAmount('½ onion')).toEqual({ number: 0.5, unit: '', name: 'onion' })
  expect(parseAmount('~1.5 cup chickpeas')).toEqual({ number: 1.5, unit: 'cup', name: 'chickpeas' })
  expect(parseAmount('parmesan')).toEqual({ number: null, unit: '', name: 'parmesan' })
})

test('the shopping list adds up', () => {
  const ramen = newRecipe({ title: 'Ramen', ingredients: ['2 eggs', '2 scallions', '1 pack noodles'] })
  const cake = newRecipe({ title: 'Cake', ingredients: ['3 eggs', '200g flour', '300 ml milk'] })
  const list = shoppingList([ramen, cake], 'milk')
  expect(list.map((i) => `${i.name} ${i.amount}`)).toEqual(['eggs 5', 'scallions 2', 'noodles 1 pack', 'flour 200 g'])
  expect(list.map((i) => i.aisle)).toEqual(['Dairy and eggs', 'Produce', 'Pantry', 'Pantry'])
  expect(dishesWith('eggs', [ramen, cake])).toEqual([ramen.title, cake.title])
  expect(dishesWith('paper towels', [ramen, cake])).toEqual([])
  expect(shoppingList([ramen, ramen], '')[0].amount).toBe('4')
})

test('aisles', () => {
  const found = Object.fromEntries(['peanut butter', 'butter', 'eggplant', 'silken tofu', 'coconut milk', 'chicken', 'red onion', 'foil'].map((n) => [n, aisleOf(n)]))
  expect(found).toEqual({
    'peanut butter': 'Pantry', butter: 'Dairy and eggs', eggplant: 'Produce', 'silken tofu': 'Produce',
    'coconut milk': 'Pantry', chicken: 'Meat and fish', 'red onion': 'Produce', foil: 'Other',
  })
})

test('suggests a recipe for leftovers', () => {
  const ramen = newRecipe({ title: 'Ramen', ingredients: ['2 eggs', '2 scallions'] })
  const rice = newRecipe({ title: 'Egg fried rice', ingredients: ['2 eggs', '1 scallion', '200g rice'] })
  const steak = newRecipe({ title: 'Steak', ingredients: ['1 steak'] })
  expect(goesWell([ramen], [ramen, steak, rice], '')).toEqual({ recipe: rice, extra: ['200g rice'] })
})

test('tidies a caption with headings', () => {
  const r = tidy(`Crispy Chili Eggs 🌶️
Ready in 15 minutes, best breakfast ever!
Ingredients:
• 2 eggs
- 1 tbsp chili oil
rice
Method
1. Heat the oil
2) Fry the eggs
#eggs #breakfast
https://www.instagram.com/reel/abc/`)
  expect(r).toMatchObject({
    title: 'Crispy Chili Eggs 🌶️', minutes: 15, vibes: ['breakfast'], source: 'instagram', shelf: 'wantToTry',
    ingredients: ['2 eggs', '1 tbsp chili oil', 'rice'], steps: ['Heat the oil', 'Fry the eggs'],
    link: 'https://www.instagram.com/reel/abc/',
  })
})

test('tidies a list without headings', () => {
  const r = tidy('Garlic pasta\n200g spaghetti\n3 cloves garlic\nBoil the pasta\n1. Fry the garlic\n2 minutes later, toss')
  expect(r.title).toBe('Garlic pasta')
  expect(r.ingredients).toEqual(['200g spaghetti', '3 cloves garlic'])
  expect(r.steps).toEqual(['Boil the pasta', 'Fry the garlic'])
  expect(r.notes).toBe('2 minutes later, toss')
})

test('tidies something spoken', () => {
  const r = tidy('Boil 200g spaghetti for 10 minutes, then melt 3 tbsp butter with 2 cloves garlic. Toss it all together.')
  expect(r.ingredients).toEqual(['200 g spaghetti', '3 tbsp butter', '2 cloves garlic'])
  expect(r.steps).toEqual(['Boil 200g spaghetti for 10 minutes', 'Melt 3 tbsp butter with 2 cloves garlic', 'Toss it all together'])
})

test('a bare reel link is kept under want to try', () => {
  expect(tidy('https://www.instagram.com/reel/abc/')).toMatchObject({ title: 'Instagram reel', source: 'instagram', shelf: 'wantToTry' })
  expect(tidy('https://notinstagram.com/x').source).toBe('link')
})

test('plans follow wishes', () => {
  const book = bookOf(
    newRecipe({ title: 'Tofu bowl', ingredients: ['tofu'], vibes: ['dinner'], minutes: 20 }),
    newRecipe({ title: 'Spinach pasta', ingredients: ['spinach', 'pasta'], vibes: ['dinner'], minutes: 25 }),
    newRecipe({ title: 'Cake', ingredients: ['flour'], vibes: ['dessert'], minutes: 90 }),
    newRecipe({ title: 'An idea' }),
  )
  for (let shuffle = 0; shuffle < 13; shuffle++) {
    expect(planWeek(book, 2, 'quick dinners, use up the spinach', shuffle)[0].title).toBe('Spinach pasta')
    const picks = planWeek(book, 3, 'no tofu', shuffle).map((r) => r.title)
    expect(picks).not.toContain('Tofu bowl')
    expect(picks).not.toContain('An idea')
  }
  expect(planWeek(b.emptyBook(), 5, '')).toEqual([])
})

test('share text and month grid', () => {
  expect(shareText(newRecipe({ title: 'Eggs', ingredients: ['2 eggs'], steps: ['Crack', 'Fry'] }))).toBe('Eggs\n\n• 2 eggs\n\n1. Crack\n2. Fry')
  const grid = monthGrid(2026, 11)
  expect(grid.slice(0, 3)).toEqual([null, null, '2026-12-01'])
  expect(grid.at(-1)).toBe('2026-12-31')
})

test('clearing the samples keeps what the user added', () => {
  const mine = newRecipe({ title: 'Mine' })
  const left = withoutSamples(b.saveRecipe(sampleBook(), mine))
  expect(left).toEqual({ ...b.emptyBook(), recipes: [mine] })
})

test('grocery names drop prep notes and amounts read well', () => {
  const a = newRecipe({ title: 'A', ingredients: ['24 oz silken tofu, drained (about two packs)', '⅓ cup pure maple syrup', '2 tbsp smooth peanut butter'] })
  const c = newRecipe({ title: 'B', ingredients: ['1 1/2 cups maple syrup', '1/2 cup peanut butter', '6.3 oz chocolate'] })
  expect(shoppingList([a, c], '').map((i) => `${i.name}: ${i.amount}`)).toEqual([
    'silken tofu: 24 oz', 'pure maple syrup: 1 5/6 cup', 'smooth peanut butter: 2 tbsp + 1/2 cup', 'chocolate: 6.3 oz',
  ])
})

test('drawings match ingredients and dishes', () => {
  const found = ['2 tbsp smooth peanut butter', '3 tbsp butter', '1/4 tsp baking powder', '1 eggplant', '2 eggs', 'sesame seeds', '1 tbsp veg oil', 'rice', 'red onion', 'foil'].map(drawingOf)
  expect(found).toEqual(['peanutbutter', 'butter', 'baking', 'eggplant', 'egg', 'seeds', 'oil', 'rice', 'redonion', 'foil'])
  const drawn = (list: string) => Object.fromEntries(list.split(', ').map((n) => [n, drawingOf(n)]))
  expect(drawn('paper towels, toilet paper, dish soap, hand soap, shampoo, sponges, trash bags, cat food, AA batteries, laundry detergent, paper plates, toothbrush, parchment paper, dishwasher tablets, baby wipes')).toEqual({
    'paper towels': 'papertowels', 'toilet paper': 'toiletpaper', 'dish soap': 'dishsoap', 'hand soap': 'pumpbottle', shampoo: 'pumpbottle', sponges: 'sponge', 'trash bags': 'trashbags', 'cat food': 'petfood',
    'AA batteries': 'battery', 'laundry detergent': 'detergent', 'paper plates': 'd_plate', toothbrush: 'toothpaste', 'parchment paper': 'foil', 'dishwasher tablets': 'detergent', 'baby wipes': 'tissues',
  })
  expect(drawn('sparkling water, coffee beans, orange juice, 1/4 cup lemon juice, chicken broth, baking soda, chocolate chips, tortilla chips, red wine vinegar, red wine, green beans, coconut milk, ice cream, tea bags, green tea, butternut squash, 1 teaspoon xanthan gum, 1/2 cup water, eggplant, sponge cake, olive oil, birthday card')).toEqual({
    'sparkling water': 'soda', 'coffee beans': 'coffee', 'orange juice': 'juice', '1/4 cup lemon juice': 'lemon', 'chicken broth': 'broth', 'baking soda': 'baking', 'chocolate chips': 'chocolate', 'tortilla chips': 'chips',
    'red wine vinegar': 'vinegar', 'red wine': 'wine', 'green beans': 'greenbeans', 'coconut milk': 'milk', 'ice cream': 'icecream', 'tea bags': 'teabags', 'green tea': 'matcha', 'butternut squash': 'pumpkin',
    '1 teaspoon xanthan gum': 'leaf', '1/2 cup water': 'water', eggplant: 'eggplant', 'sponge cake': 'd_cake', 'olive oil': 'oil', 'birthday card': 'leaf',
  })
  expect(['paper towels', 'cat food', 'shaving cream', 'dish soap', 'chicken broth', 'grapes', 'coffee', 'ice cream', 'green beans', 'eggplant'].map(aisleOf)).toEqual(
    ['Other', 'Other', 'Other', 'Other', 'Pantry', 'Produce', 'Pantry', 'Frozen', 'Produce', 'Produce'])
  const dishes = ['Stir fry tomato and egg', 'Matcha white chocolate cookies', '123 mug cake', 'Tang yuan', 'Tofu choco mousse', 'Tofu ginger sesame salad', 'Baked yogurt bars', 'Mystery'].map(drawingOfDish)
  expect(dishes).toEqual(['d_tomatoegg', 'd_matchacookies', 'd_mug', 'd_soup', 'd_mousse', 'd_salad', 'd_bars', 'd_plate'])
})

test('a dish is lifted off the table', () => {
  const w = 140, h = 120, px = new Uint8ClampedArray(w * h * 4)
  const isPlate = (x: number, y: number) => (x - 68) ** 2 + (y - 62) ** 2 < 38 ** 2
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const noise = ((x * 7919 + y * 104729) % 23) - 11, food = (x - 68) ** 2 + (y - 62) ** 2 < 22 ** 2
    const c = food ? [190, 60, 40] : isPlate(x, y) ? [238, 236, 228] : [120, 84, 52]
    px.set([...c.map((v) => v + noise), 255], (y * w + x) * 4)
  }
  const mask = findDish(px, w, h, { x: 70, y: 60, rx: 56, ry: 52 })!
  let wrong = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!!mask[y * w + x] !== isPlate(x, y)) wrong++
  expect(wrong / (w * h)).toBeLessThan(0.01)
})

test('a photo is only forgotten when no meal uses it', () => {
  const book = { ...b.emptyBook(), meals: ['a', 'b'].map((id) => ({ id, day: '2026-05-01', title: 'Eggs', recipeId: null, photo: 'p' })) }
  expect(b.isPhotoUsed(b.deleteMeal(book, 'a'), 'p')).toBe(true)
  expect(b.isPhotoUsed(b.deleteMeal(b.deleteMeal(book, 'a'), 'b'), 'p')).toBe(false)
  expect(b.earlierPhotos({ ...book, meals: [...book.meals, { id: 'c', day: '2026-06-01', title: 'Rice', recipeId: 'r', photo: 'q' }] }, 'r')).toEqual(['q', 'p'])
})

test('every recipe gets its own painting, and the same one each time', () => {
  const dish = (title: string, ingredients: string[] = [], look = 0) => ({ id: title, title, ingredients, vibes: [], look })
  const pho = dish('Chicken pho', ['rice noodles', 'chicken', 'lime'])
  expect(paintDish(pho)).toBe(paintDish(pho))
  expect(paintDish({ ...pho, look: 1 })).not.toBe(paintDish(pho))
  expect(paintDish({ ...pho, ingredients: ['tofu'] })).not.toBe(paintDish(pho))
  const kinds = { 'Fish tacos': 'tacos', 'Rice pudding': 'cup', 'Egg salad sandwich': 'stack', 'Pancakes': 'pancakes', 'Carrot cake': 'cake', 'Dumpling lasagna': 'tray', 'Tomato soup': 'soup', 'Mystery': 'mix' }
  for (const [title, kind] of Object.entries(kinds)) {
    expect(kindOf(dish(title)), title).toBe(kind)
    expect(paintDish(dish(title, ['1 egg', '2 cherry tomatoes', '<b>&'])), title).not.toMatch(/undefined|NaN|<b>/)
  }
})

test('the pile on the first page follows the cooking of the week, a little at a time', () => {
  const start = '2026-03-02'
  const often = newRecipe({ title: 'Eggs', ingredients: ['2 eggs', 'butter', 'bread', 'milk'], cookedOn: [start] })
  const later = newRecipe({ title: 'Curry', ingredients: ['pumpkin', 'chickpeas', 'garlic', 'ginger'], cookedOn: [addDays(start, 6)] })
  const pileOn = (days: number) => bannerDrawings(bookOf(often, { ...later, cookedOn: days < 6 ? [] : later.cookedOn }), 8, addDays(start, days))
  const curry = (days: number) => pileOn(days).filter((d) => ['pumpkin', 'chickpea', 'garlic', 'ginger'].includes(d)).length
  expect(pileOn(0)).toHaveLength(8)
  expect(curry(0)).toBe(0)
  expect(curry(6)).toBeGreaterThanOrEqual(4)
  expect(curry(6)).toBeLessThan(8)
  expect(curry(8)).toBeGreaterThanOrEqual(curry(6))
  expect(bannerDrawings(b.emptyBook(), 8)).toEqual([])
})

test('adding a recipe to the grocery list keeps what is already there', () => {
  const soup = newRecipe({ title: 'Soup', ingredients: ['2 carrots', '1 onion'] }), stew = newRecipe({ title: 'Stew', ingredients: ['3 carrots', '1 potato'] })
  let book = addToGroceries(bookOf(soup, stew), soup.id)
  book = { ...book, groceries: book.groceries.map((g) => ({ ...g, isInCart: true })) }
  book = addToGroceries(addToGroceries(book, stew.id), stew.id)
  expect(book.groceries.map((g) => [g.name, g.amount, g.isInCart])).toEqual([['carrots', '5', false], ['onion', '1', true], ['potato', '1', false]])
  expect(shopFor(book, [soup.id]).groceries.map((g) => g.name)).toEqual(['carrots', 'onion'])
  expect(b.deleteRecipe(book, stew.id).shopFor).toEqual([soup.id])
})

test('meals on the plan can be moved, and filling leaves them alone', () => {
  const eggs = newRecipe({ title: 'Eggs', vibes: ['breakfast'], ingredients: ['egg'] }), curry = newRecipe({ title: 'Curry', vibes: ['dinner'], ingredients: ['pumpkin'] })
  const day = today(), days = [0, 1, 2].map((n) => addDays(day, n))
  let book = b.addToPlan(bookOf(eggs, curry), [{ day, slot: 'lunch', recipeId: curry.id }, { day, slot: 'dinner', recipeId: curry.id }])
  book = b.movePlanned(book, book.plan[0].id, days[1], 'breakfast')
  expect(b.planFor(book, days[1], 'breakfast')).toHaveLength(1)
  expect(b.planFor(book, day, 'lunch')).toEqual([])
  expect(b.movePlanned(book, b.planFor(book, day, 'dinner')[0].id, days[1], 'breakfast').plan).toHaveLength(1)
  const added = fillWeek(book, days, ['breakfast', 'dinner'], '')
  expect(added.map((p) => [p.day, p.slot, p.recipeId])).toEqual([[days[0], 'breakfast', eggs.id], [days[2], 'breakfast', eggs.id], [days[1], 'dinner', curry.id], [days[2], 'dinner', curry.id]])
  const old = b.readBook({ ...book, plan: [{ id: 'x', day, recipeId: eggs.id }], shopFor: undefined })
  expect(old.plan[0].slot).toBe('breakfast')
  expect(old.shopFor).toEqual([])
})

test('a messy reel caption becomes a recipe', () => {
  const r = tidy(`https://www.instagram.com/reel/abc/
Creamy Miso Noodles 🍜
Save this for your next lazy dinner!
Ingredients (serves 2):
For the sauce:
🥣 2 tbsp white miso
🧄 3 cloves garlic
✅ 200g udon noodles
Method:
1️⃣ Boil the noodles until just tender
2️⃣ Whisk the miso with a splash of noodle water
Follow @somebody for more
@somebody
#miso #easydinner`)
  expect(r).toMatchObject({
    title: 'Creamy Miso Noodles 🍜', source: 'instagram',
    ingredients: ['2 tbsp white miso', '3 cloves garlic', '200g udon noodles'],
    steps: ['Boil the noodles until just tender', 'Whisk the miso with a splash of noodle water'], notes: '',
  })
})

test('a video description becomes a recipe', () => {
  const r = tidy(`https://youtube.com/shorts/jNQXAC9IVRw
0:00 Intro
You'll need: 2 eggs, rice (day old, cold), 1 tbsp soy sauce.
Scramble the eggs softly in a hot pan
Fry the rice until the edges are crisp
Subscribe for more!
12K views`, 'Egg fried rice')
  expect(r.title).toBe('Egg fried rice')
  expect(r.ingredients).toEqual(['2 eggs', 'rice (day old, cold)', '1 tbsp soy sauce'])
  expect(r.steps).toEqual(['Scramble the eggs softly in a hot pan', 'Fry the rice until the edges are crisp'])
  expect(r.notes).toBe('')
})

test('finds the video in every kind of YouTube link', () => {
  for (const link of ['https://youtube.com/shorts/jNQXAC9IVRw?si=x', 'https://www.youtube.com/watch?v=jNQXAC9IVRw&t=3', 'https://youtu.be/jNQXAC9IVRw', 'https://m.youtube.com/shorts/jNQXAC9IVRw']) expect(videoIdIn(link)).toBe('jNQXAC9IVRw')
  for (const link of ['https://notyoutube.com/shorts/jNQXAC9IVRw', 'https://youtube.com/@cook', 'hello']) expect(videoIdIn(link)).toBe('')
})

test('a pasted transcript becomes a rough recipe', () => {
  const r = tidy(`https://youtube.com/shorts/jNQXAC9IVRw
0:00
this is the best one I've ever made so you're gonna start by adding two tablespoons of butter
0:04
4 seconds
into a hot pan then add three cloves of garlic and cook for 2 minutes
0:09
9 seconds
[Music]
0:12
now pour in half a cup of heavy cream and 200 grams of cooked pasta
0:16
once it's thick toss it with a handful of parmesan and serve`, 'Garlic pasta')
  expect(r.title).toBe('Garlic pasta')
  expect(r.ingredients).toEqual(['2 tablespoons butter', '3 cloves garlic', '1/2 cup heavy cream', '200 grams cooked pasta', '1 handful parmesan'])
  expect(r.steps).toHaveLength(4)
  expect(r.steps[1]).toBe('Add 3 cloves of garlic and cook for 2 minutes')
})

test('a transcript with punctuation works, and chapters are not a transcript', () => {
  const r = tidy('0:00 Okay, 2 eggs.\n0:02 Whisk them with 1 tbsp soy sauce.\n0:05 Steam it for ten minutes.\n0:08 That one is so good.')
  expect(r.ingredients).toEqual(['2 eggs', '1 tbsp soy sauce'])
  expect(tidy('0:00 start by pressing one block of tofu\n0:02 then add a quarter cup of soy sauce\n0:04 fry it\n0:06 and eat').ingredients).toEqual(['1 block tofu', '1/4 cup soy sauce'])
  expect(r.steps).toEqual(['Whisk them with 1 tbsp soy sauce', 'Steam it for 10 minutes'])
  expect(tidy('Soup\n0:00 Intro\n0:10 Chop\n0:20 Boil\n0:30 Eat\nIngredients:\n2 carrots').ingredients).toEqual(['2 carrots'])
})

test('amounts can be halved and doubled', () => {
  const both = (text: string) => [scaleIngredient(text, 0.5), scaleIngredient(text, 2)]
  expect(both('1/2 cup milk')).toEqual(['1/4 cup milk', '1 cup milk'])
  expect(both('1 1/2 cups flour (180 g)')).toEqual(['3/4 cup flour (90 g)', '3 cups flour (360 g)'])
  expect(both('⅓ cup pure maple syrup')).toEqual(['1/6 cup pure maple syrup', '2/3 cup pure maple syrup'])
  expect(both('200g noodles')).toEqual(['100g noodles', '400g noodles'])
  expect(both('125g butter')).toEqual(['62.5g butter', '250g butter'])
  expect(both('2 eggs')).toEqual(['1 egg', '4 eggs'])
  expect(both('2 egg yolks')).toEqual(['1 egg yolks', '4 egg yolks'])
  expect(both('2-3 cloves garlic')).toEqual(['1-1 1/2 cloves garlic', '4-6 cloves garlic'])
  expect(both('1 can (400 g) chickpeas')).toEqual(['1/2 can (400 g) chickpeas', '2 cans (400 g) chickpeas'])
  expect(both('~1.5 cup chickpeas')).toEqual(['~3/4 cup chickpeas', '~3 cups chickpeas'])
  expect(both('24 oz silken tofu, drained (approx. 600 g, about two 12-oz packs)')[1]).toBe('48 oz silken tofu, drained (approx. 1200 g, about 4 12-oz packs)')
  expect(both('1 cup + 2 tbsp sugar')).toEqual(['1/2 cup + 1 tbsp sugar', '2 cups + 4 tbsp sugar'])
  expect(both('butter 200g')).toEqual(['butter 100g', 'butter 400g'])
  expect(both('1,000 g flour')).toEqual(['500 g flour', '2000 g flour'])
  for (const same of ['salt to taste', 'cinnamon', '70% dark chocolate', '5-spice powder', '00 flour']) expect(both(same)).toEqual([same, same])
})

test('the grocery list counts servings and keeps up with the plan', () => {
  const bars = newRecipe({ title: 'Baked yogurt bars', makes: 8, ingredients: ['500g yogurt', '2 eggs'] })
  const day = today(), on = (n: number) => ({ day: addDays(day, n), slot: 'breakfast' as const, recipeId: bars.id })
  const step = (book: b.Book, edit: (book: b.Book) => b.Book) => keepUp(book, edit(book))
  const amounts = (book: b.Book) => book.groceries.map((g) => g.amount)
  const planned = step(bookOf(bars), (x) => b.addToPlan(x, [on(1)]))
  expect(planned.groceries).toEqual([])
  let book = step(planned, (x) => listPlanned(x, x.plan))
  expect(amounts(book)).toEqual(['500 g', '2'])
  book = { ...book, groceries: book.groceries.map((g) => ({ ...g, isInCart: true })) }
  book = step(book, (x) => b.addToPlan(x, [on(2)]))
  book = step(book, (x) => listPlanned(x, x.plan))
  expect(amounts(book)).toEqual(['500 g', '2'])
  expect(book.groceries.every((g) => g.isInCart)).toBe(true)
  expect(amounts(step(book, (x) => ({ ...x, eaters: 5 })))).toEqual(['1000 g', '4'])
  const halved = step(book, (x) => b.saveRecipe(x, { ...bars, size: 0.5 }))
  expect(amounts(halved)).toEqual(['250 g', '1'])
  expect(amounts(step(halved, (x) => ({ ...x, eaters: 3 })))).toEqual(['500 g', '2'])
  expect(amounts(step(book, (x) => b.saveRecipe(x, { ...bars, makes: null })))).toEqual(['1000 g', '4'])
  book = step(book, (x) => b.removeFromPlan(x, x.plan.map((p) => p.id)))
  expect(book.shopFor).toEqual([])
  expect(book.groceries).toEqual([])
})

test('servings and size are kept, and older books get the defaults', () => {
  const read = b.readBook({ recipes: [{ title: 'Old' }, { title: 'New', makes: 8, size: 2 }, { title: 'Odd', makes: -1, size: 9 }] })
  expect(read.recipes.map((r) => [r.makes, r.size])).toEqual([[null, 1], [8, 2], [null, 1]])
  expect(read.eaters).toBe(1)
  expect(tidy('Yogurt bars\nServes 8\nIngredients\n2 eggs\nSteps\nBake')).toMatchObject({ title: 'Yogurt bars', makes: 8, ingredients: ['2 eggs'], steps: ['Bake'], notes: '' })
  expect(tidy('Cookies\nMakes 24 cookies\nIngredients (serves 4):\n2 eggs').makes).toBe(4)
})

test('marking as cooked can be undone', () => {
  const cod = newRecipe({ title: 'Cod', shelf: 'wantToTry' }), eggs = newRecipe({ title: 'Eggs', cookedOn: ['2026-01-01'] })
  const start = b.place(bookOf(cod, eggs), eggs.id, 0)
  const first = b.place(b.markCooked(start, cod.id), cod.id, 0)
  expect(b.undoCooked(first, cod.id, { shelf: 'wantToTry', wasRanked: false })).toEqual(start)
  expect(b.undoCooked(b.markCooked(start, eggs.id), eggs.id, { shelf: 'mine', wasRanked: true })).toEqual(start)
})

test('text from pictures is put back together', () => {
  const line = (text: string, x: number, y: number, sureness = 90): Line => {
    const words = text.split(/ (?=\S)/).reduce<Word[]>((all, w) => { const x0 = all.length ? all.at(-1)!.x1 + 10 : x; return w.startsWith('@') ? [...all, { text: w.slice(1), x0: 500, x1: 500 + w.length * 10, y0: y, y1: y + 20, sureness }] : [...all, { text: w, x0, x1: x0 + w.length * 10, y0: y, y1: y + 20, sureness }] }, [])
    return { text: words.map((w) => w.text).join(' '), x0: x, x1: words.at(-1)!.x1, y0: y, y1: y + 20, sureness, words }
  }
  expect(joinLines([[line('Steps', 0, 0), line('1. Mix the oats and the honey then press it into', 0, 30), line('the pan and bake for', 0, 60), line('2. Cool', 0, 90)]]))
    .toBe('Steps\n1. Mix the oats and the honey then press it into the pan and bake for\n2. Cool')
  expect(joinLines([[line('e 3eggs', 0, 0, 25), line('« 11/2 cups oats', 0, 30), line('e 1tsp salt', 0, 60), line('w~ x', 0, 90, 5)]])).toBe('• 3 eggs\n• 1 1/2 cups oats\n• 1 tsp salt')
  expect(findColumns([line('Soup', 0, 0), line('2 lemons @Warm the oil', 0, 40), line('1 onion @and cook it', 0, 70), line('3 cloves garlic @until soft', 0, 100)])).toMatchObject({ top: 40 })
  expect(findColumns([line('Flour @200 g', 0, 0), line('Sugar @1/2 cup', 0, 30), line('Eggs @3', 0, 60)])).toBeNull()
  expect(findColumns([line('Just some text', 0, 0), line('and more', 0, 30)])).toBeNull()
})
