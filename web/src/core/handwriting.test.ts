import { expect, test } from 'vitest'
import { bestLines, fixWords, looksHandwritten } from './handwriting'
import type { Line } from './scan'

const line = (text: string, y: number, sureness = 45): Line => ({
  text, sureness, x0: 0, x1: 300, y0: y, y1: y + 30,
  words: text.split(' ').map((t, i) => ({ text: t, sureness, x0: i * 60, x1: i * 60 + 50, y0: y, y1: y + 30 })),
})
const fix = (text: string, sureness = 45) => fixWords(text.split(' ').map((t) => ({ text: t, sureness })))

test('near misses become the recipe word they look like', () => {
  expect(fix('chuclepeas')).toBe('chickpeas')
  expect(fix('chocdlatve')).toBe('chocolate')
  expect(fix('2 thsp soy')).toBe('2 tbsp soy')
  expect(fix('2eggs')).toBe('2 eggs')
  expect(fix('Peanut Latter')).toBe('Peanut butter')
})

test('amounts, names and words it was sure of are left alone', () => {
  expect(fix('200 g gnocchi')).toBe('200 g gnocchi')
  expect(fix("Isabella's")).toBe("Isabella's")
  expect(fix('latter', 95)).toBe('latter')
  expect(fix('1/2 cup farro')).toBe('1/2 cup farro')
})

test('the best reading of each line wins, in order down the page', () => {
  expect(bestLines([
    [line('[sabella’s special recipe', 0), line('= chuclepeas', 50), line('~ maple rep', 100)],
    [line('T maple Syrup', 100), line('Isablla special rape', 0, 30), line('- chickpeas', 50)],
  ])).toBe('Isabella’s special recipe\n• chickpeas\n• maple Syrup')
})

test('a stroke before a word is a 1', () => {
  expect(bestLines([[line('- | banana', 0, 90)], [line('- | banana', 0, 90)]])).toBe('• 1 banana')
})

test('print is not taken for handwriting', () => {
  expect(looksHandwritten([line('200 g spaghetti', 0, 92)])).toBe(false)
  expect(looksHandwritten([line('chuclepeas', 0, 40)])).toBe(true)
  expect(looksHandwritten([])).toBe(false)
})
