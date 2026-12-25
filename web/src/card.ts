import { facts, type Recipe } from './core/recipe'

/** Draws the recipe as a picture for Messages. */
export async function drawCard(recipe: Recipe): Promise<File> {
  const serif = '"Newsreader Variable", Georgia, serif'
  const mono = '"Courier Prime", monospace'
  await Promise.all([document.fonts.load(`40px ${serif}`), document.fonts.load(`20px ${mono}`)])

  const width = 1080, edge = 40, inside = 84, room = width - (edge + inside) * 2, left = edge + inside
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!

  type Line = { text: string; font: string; color: string; x: number; height: number; mark?: string }
  const lines: Line[] = []
  const write = (text: string, font: string, height: number, { color = '#2e2b25', indent = 0, mark = '' } = {}) => {
    c.font = font
    let line = '', isFirst = true
    const push = () => {
      lines.push({ text: line, font, color, x: left + indent, height, mark: isFirst ? mark : '' })
      isFirst = false
    }
    for (const word of text.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word
      if (line && c.measureText(longer).width > room - indent) { push(); line = word } else line = longer
    }
    push()
  }
  const gap = (height: number) => lines.push({ text: '', font: '', color: '', x: 0, height })

  write(recipe.title, `84px ${serif}`, 92)
  if (facts(recipe)) { gap(10); write(facts(recipe), `34px ${mono}`, 48) }
  if (recipe.ingredients.length) gap(36)
  for (const i of recipe.ingredients) write(i, `42px ${serif}`, 58)
  if (recipe.steps.length) gap(36)
  recipe.steps.forEach((s, i) => { write(s, `42px ${serif}`, 58, { indent: 64, mark: `${i + 1}` }); gap(10) })
  gap(36)
  write('from my Cilantro', `30px ${mono}`, 40, { color: '#3f5b31' })

  const height = lines.reduce((sum, l) => sum + l.height, 0) + (edge + inside) * 2
  canvas.width = width
  canvas.height = height
  c.fillStyle = '#8db36b'
  c.fillRect(0, 0, width, height)
  c.fillStyle = '#efe9dc'
  c.beginPath()
  c.moveTo(edge, edge + 9); c.lineTo(width - edge, edge); c.lineTo(width - edge - 9, height - edge - 6); c.lineTo(edge + 9, height - edge)
  c.fill()
  let y = edge + inside
  for (const line of lines) {
    c.font = line.font
    c.textBaseline = 'middle'
    if (line.mark) { c.fillStyle = '#3f5b31'; c.fillText(line.mark, left, y + line.height / 2) }
    c.fillStyle = line.color
    c.fillText(line.text, line.x, y + line.height / 2)
    y += line.height
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw new Error("The card couldn't be drawn.")
  return new File([blob], `${recipe.title.replace(/[^\p{L}\p{N}]+/gu, '-') || 'recipe'}.png`, { type: 'image/png' })
}

/** Opens the share sheet, or downloads the file where there isn't one. */
export async function sendFile(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (error) {
      if ((error as Error).name === 'AbortError') return
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** Opens the share sheet, or copies the text. Says which one happened. */
export async function sendText(text: string): Promise<'shared' | 'copied'> {
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'shared'
    }
  }
  await navigator.clipboard.writeText(text)
  return 'copied'
}
