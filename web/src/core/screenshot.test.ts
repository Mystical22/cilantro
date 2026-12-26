import { expect, test } from 'vitest'
import { dropPhone, joinLines, joinPages, type Line } from './scan'
import { tidy } from './tidy'

const line = (text: string, y: number, sureness = 95): Line => ({
  text, sureness, x0: 50, x1: 50 + text.length * 10, y0: y, y1: y + 40,
  words: text.split(' ').map((t) => ({ text: t, sureness, x0: 50, x1: 90, y0: y, y1: y + 40 })),
})
const post = [
  line('16:05 ¢ ol TE', 77, 56), line('7 m J 1%', 185, 47), line('24 . someone & | Follow', 1131, 67),
  line('@someone These garlic knots are my favorite!', 1281), line('Ingredients:', 1504), line('2 puff pastry sheets', 1565),
  line('Join the conversation... 5]', 2373, 80),
]
const read = (lines: Line[], shape: number) => joinLines(dropPhone([lines], shape))

test('the phone and the app are left out of a screenshot', () => {
  expect(read(post, 2.17)).toBe('These garlic knots are my favorite!\nIngredients:\n2 puff pastry sheets')
})

test('a photo of a page keeps everything, even what was hard to read', () => {
  const page = [line('Garlic Knots', 0, 60), line('2 puff pastry sheets', 100), line('bake until golden', 200, 70)]
  expect(dropPhone([page], 1.33)).toEqual([page])
})

test('overlapping screenshots are joined without repeats', () => {
  expect(joinPages(['Ingredients:\n2 eggs\n1 block mozzarella\n2 tbsp garlic bu', '1 block mozzarella\n2 tbsp garlic butter\nparsley']))
    .toBe('Ingredients:\n2 eggs\n1 block mozzarella\n2 tbsp garlic butter\nparsley')
  expect(joinPages(['2 eggs\n30 g butter', '100 g flour'])).toBe('2 eggs\n30 g butter\n100 g flour')
})

test('a caption can name the dish', () => {
  const made = tidy('These puff pastry christmas trees are one of my favorite appetizers to make!\nIngredients:\n2 puff pastry sheets')
  expect(made.title).toBe('Puff pastry christmas trees')
  expect(made.ingredients).toEqual(['2 puff pastry sheets'])
  expect(tidy('This recipe is so good, make it tonight!\nIngredients:\n2 eggs').title).toBe('')
})
