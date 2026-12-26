/** A line of text found in a picture, and where it was. */
export interface Line extends Word { words: Word[] }
export interface Word { text: string; x0: number; x1: number; y0: number; y1: number; sureness: number }

/** Bullets often come out as a stray letter or sign. */
const bullet = /^(?:[•·∙◦○●▪■□▢☐*«»¢©®°@~+>|-]|[eo](?=\s+\S))\s*/
const startsNew = /^(?:•|\d+[.)]\s|step\s*\d|[½¼¾⅓⅔⅛]|\d+(?:[./\s]*\d+)?\s*(?!(?:°|degrees?|minutes?|mins?|hours?|hrs?|seconds?|secs?|times?|more|[cf]\b))[a-z])/i
const heading = /^\W*(?:ingredients?|steps?|instructions?|directions?|method|preparation|notes?|tips?|serves|servings|makes|yields?|for the)\b/i

/** Fixes what's nearly always a slip: "11/2 cups" is 1 1/2, and "1tsp" is 1 tsp. */
const mend = (text: string) => text.trim().replace(/\s+/g, ' ').replace(bullet, '• ')
  .replace(/(?<![\d/.])([1-9])(1\/[2348]|2\/3|3\/[48])(?!\d)/g, '$1 $2')
  .replace(/(\d)(?=[a-z]{3,})/gi, '$1 ')
  .replace(/\s+[#&@*~|_=]+$/, '')

/**
 * Puts the lines of a picture back together. A sentence that wraps onto the next line
 * is one step, not two, so a line that filled the width runs on into the one below it.
 */
export function joinLines(blocks: Line[][]): string {
  return blocks.map((block) => {
    // Bullets make the reader unsure of the whole line, so an amount and a word is worth keeping.
    const lines = block.filter((l) => /[\p{L}\p{N}]/u.test(l.text) && l.sureness > (/^(?:• )?\d.*[a-z]{3}/i.test(mend(l.text)) ? 15 : 40))
    const right = Math.max(...lines.map((l) => l.x1)), left = Math.min(...lines.map((l) => l.x0))
    const joined: string[] = []
    lines.forEach((line, i) => {
      const text = mend(line.text), before = lines[i - 1]
      const height = line.y1 - line.y0
      const runsOn = before
        && line.y0 - before.y1 < height * 0.9
        && before.x1 > left + (right - left) * 0.72
        && !startsNew.test(text) && !heading.test(text) && !heading.test(before.text)
        && (/^[a-z(]/.test(text) || !/[.!?:]$/.test(before.text.trim())) && (/^[^A-Z]/.test(text) || before.text.length > 38)
      if (runsOn) joined[joined.length - 1] = `${joined.at(-1)!.replace(/(\p{L})-$/u, '$1')}${/\p{L}-$/u.test(joined.at(-1)!) ? '' : ' '}${text}`
      else joined.push(text)
    })
    return joined.join('\n')
  }).filter(Boolean).join('\n')
}

const justAnAmount = /^[\d\s./½¼¾⅓⅔⅛-]+(?:g|kg|ml|l|oz|lbs?|cups?|tbsp|tsp|tablespoons?|teaspoons?)?\.?$/i

/**
 * Finds the gap between two columns, and where they start. A list with its amounts
 * lined up on one side has a gap as well, but there both sides belong together.
 */
export function findColumns(lines: Line[]): { x: number; top: number } | null {
  const gaps = lines.flatMap((line) => line.words.slice(1).flatMap((word, i) => {
    const before = line.words[i]
    return word.x0 - before.x1 > (line.y1 - line.y0) * 1.3
      ? [{ line, from: before.x1, to: word.x0, left: line.words.slice(0, i + 1), right: line.words.slice(i + 1) }] : []
  }))
  const say = (words: Word[]) => words.map((w) => w.text).join(' ')
  const found = gaps.map(({ from, to }) => {
    const x = (from + to) / 2, around = gaps.filter((g) => g.from < x && g.to > x)
    const top = Math.min(...around.map((g) => g.line.y0))
    const across = lines.filter((l) => l.y0 > top && l.words.some((w) => w.x0 < x && w.x1 > x)).length
    return { x, top, around, across }
  }).sort((a, b) => b.around.length - b.across - (a.around.length - a.across))[0]
  if (!found || found.around.length < 3 || found.across > found.around.length / 3) return null
  const amounts = (side: 'left' | 'right') => found.around.filter((g) => justAnAmount.test(say(g[side]))).length
  if (Math.max(amounts('left'), amounts('right')) > found.around.length / 2) return null
  return { x: found.x, top: found.top }
}
