import { expect, it } from 'vitest'
import { drawingOf } from './pictures'
import { aisleOf } from './shopping'

const files = Object.keys(import.meta.glob('../art/*.webp')).map((f) => f.slice(7, -5))
const same = (list: string) => list.split(', ').map((pair) => pair.split(': ')).forEach(([words, art]) => {
  expect(drawingOf(words), words).toBe(art)
  expect(files).toContain(art)
})

it('tells frozen fruit from fresh', () => {
  same('frozen blueberries: f_blueberries, 2 cups frozen mango chunks: f_mango, frozen mixed berries: f_berries, frozen strawberries: f_strawberries, frozen fruit: f_fruit, frozen cherries: f_cherries')
  same('blueberries: blueberries, mango: mango, strawberries: berry, dried cranberries: berry, cherries: cherries, frozen strawberry yogurt: icecream, frozen vegetables: f_vegetables, frozen blueberry waffles: waffles')
  expect(aisleOf('frozen blueberries')).toBe('Frozen')
  expect(aisleOf('cherries')).toBe('Produce')
})

it('knows Asian groceries', () => {
  same('baby bok choy: bokchoy, napa cabbage: napa, daikon: daikon, lotus root: lotus, enoki mushrooms: enoki, bean sprouts: sprouts, soybean sprouts: sprouts, brussels sprouts: brussels, snow peas: snowpeas, bitter melon: bittermelon, lemongrass: lemongrass, taro: taro')
  same('bamboo shoots: bamboo, nori: nori, kimchi: kimchi, rice cakes: ricecakes, frozen dumplings: dumplings, dumpling wrappers: wrappers, rice paper: wrappers, fish balls: fishcake, tapioca pearls: boba, star anise: staranise, dragon fruit: dragonfruit, lychee: lychee')
  for (const name of ['bok choy', 'bean sprouts', 'bitter melon', 'daikon', 'kimchi', 'lemongrass', 'dumpling wrappers']) expect(aisleOf(name), name).toBe('Produce')
  expect(aisleOf('dumplings')).toBe('Frozen')
  expect(aisleOf('nori')).toBe('Pantry')
})

it('has a picture for everyday things', () => {
  same('pears: pear, leeks: leek, beets: beet, bacon: bacon, italian sausage: sausage, corn tortillas: tortillas, tortilla chips: chips, bagels: bagel, croissants: croissant, canned tomatoes: can, canned tuna: can, sour cream: sourcream, tea bags: teabags, french fries: fries')
  same('ice: ice, ice cream: icecream, rice: rice, spices: spice, juice: juice, crab: crab, scallops: scallops, squid: squid, dates: raisins, figs: figs, pomegranate: pomegranate, half and half: milk, naan: tortillas, kombucha: leaf')
  same('matcha: matcha, fish sauce: sauce, cherry tomatoes: tomato, brown rice: rice, blueberry jam: jar, soy sauce: soysauce, napkins: tissues, potatoes: potato, canned chickpeas: chickpea, peanuts: nuts, walnuts: nuts, coconut: coconut, nutmeg: cinnamon')
})
