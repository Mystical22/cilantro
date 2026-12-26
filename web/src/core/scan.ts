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
  .replace(/\s+[#&@*~|_=+"“”‘’']+$/, '')
  .replace(/\bthsp\b/gi, 'tbsp')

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

/** Buttons and labels around a post. */
const appWords = /\bfollow(?:ing)?\W*$|\b(?:join the conversation|add a comment|view all \d*\s*comments?|view replies|see translation|liked by|original audio|send message)\b|^\W*(?:[\d,.]+[km]?\s+(?:likes?|views?|comments?)|reply|posts|reels|comments|for you)\W*$/i
const clock = /^\W*\d{1,2}:\d{2}\b/

/**
 * Leaves out what a phone puts around a recipe: the clock, the app's buttons, and marks
 * that were really part of a photo. `shape` is how many times taller than wide the picture is.
 */
export function dropPhone(blocks: Line[][], shape: number): Line[][] {
  const all = blocks.flat(), sure = all.filter((l) => l.sureness >= 85 && l.words.length > 1 && !appWords.test(l.text) && !clock.test(l.text))
  if (!sure.length || (shape < 1.9 && !all.some((l) => appWords.test(l.text)))) return blocks
  const top = Math.min(...sure.map((l) => l.y0)), bottom = Math.max(...sure.map((l) => l.y1))
  return blocks.map((b) => b
    .filter((l) => !appWords.test(l.text) && (l.sureness >= 85 || (l.y1 > top && l.y0 < bottom)) && !(clock.test(l.text) && l.y0 <= top))
    // Captions start with the name of whoever posted them.
    .map((l) => (/^@[\w.]+\s+\S/.test(l.text) ? { ...l, text: l.text.replace(/^@[\w.]+\s+/, ''), words: l.words.slice(1) } : l)))
    .filter((b) => b.length)
}

/** Joins pages. Screenshots of a long caption overlap, so lines at the end of one can start the next. */
export function joinPages(pages: string[]): string {
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  return pages.filter(Boolean).reduce<string[]>((before, page) => {
    const next = page.split('\n')
    for (let n = Math.min(before.length, next.length); n > 0; n--) {
      const end = before.slice(-n)
      // The last line may have been cut off by the bottom of the screen.
      const cut = n > 1 && next[n - 1].startsWith(end[n - 1])
      if (end.every((l, i) => same(l, next[i]) || (cut && i === n - 1)) && end.join('').length > 11) return [...before.slice(0, -n), ...next]
    }
    return [...before, ...next]
  }, []).join('\n')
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
