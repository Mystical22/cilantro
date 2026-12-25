import { drawingOf } from './core/pictures'
import { dishImage, drawings } from './pictures'
import { facts, type Recipe } from './core/recipe'

const load = async (src: string) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

/** Draws the recipe as a picture for Messages, with every ingredient painted. */
export async function drawCard(recipe: Recipe, photo?: string): Promise<File> {
  const serif = '"Newsreader Variable", Georgia, serif', sans = '"Instrument Sans Variable", sans-serif'
  const ink = '#2b2a22', width = 1080, edge = 72, room = width - edge * 2
  const [dish, ...ingredients] = await Promise.all([
    (photo ? Promise.resolve(photo) : dishImage(recipe)).then(load),
    ...recipe.ingredients.map((i) => load(drawings[drawingOf(i)])),
    document.fonts.load(`40px ${serif}`), document.fonts.load(`30px ${sans}`),
  ]) as HTMLImageElement[]
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!

  const wrap = (text: string, font: string, most: number) => {
    c.font = font
    const lines = ['']
    for (const word of text.split(/\s+/)) {
      const longer = `${lines.at(-1)} ${word}`.trim()
      if (lines.at(-1) && c.measureText(longer).width > most) lines.push(word)
      else lines[lines.length - 1] = longer
    }
    return lines
  }
  const picture = (image: HTMLImageElement, x: number, y: number, size: number) => {
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight), w = image.naturalWidth * scale, h = image.naturalHeight * scale
    c.drawImage(image, x + (size - w) / 2, y + (size - h) / 2, w, h)
  }

  /** Goes through the card once to measure it and once to draw it. */
  const paint = (isDrawing: boolean): number => {
    let y = edge
    const text = (lines: string[], font: string, x: number, height: number, color = ink, align: CanvasTextAlign = 'left', top = y) => {
      c.font = font
      c.fillStyle = color
      c.textAlign = align
      c.textBaseline = 'middle'
      if (isDrawing) lines.forEach((line, i) => c.fillText(line, x, top + height * (i + 0.5)))
      return lines.length * height
    }
    const rule = () => {
      if (isDrawing) { c.fillStyle = ink; c.fillRect(edge, y, room, 2) }
      y += 40
    }
    const title = wrap(recipe.title, `96px ${serif}`, room - 400)
    if (isDrawing) picture(dish, width - edge - 350, edge, 350)
    const titleHeight = text(title, `96px ${serif}`, edge, 96)
    const factHeight = facts(recipe) ? text(wrap(facts(recipe), `32px ${sans}`, room - 400), `32px ${sans}`, edge, 46, '#625d4e', 'left', y + titleHeight + 18) : 0
    y += Math.max(350, titleHeight + factHeight + 18) + 44

    if (recipe.ingredients.length) {
      rule()
      const columns = 4, cell = room / columns
      for (let row = 0; row < recipe.ingredients.length; row += columns) {
        let tallest = 0
        recipe.ingredients.slice(row, row + columns).forEach((ingredient, i) => {
          const x = edge + cell * i
          if (isDrawing) picture(ingredients[row + i], x + cell / 2 - 70, y, 140)
          tallest = Math.max(tallest, text(wrap(ingredient, `28px ${sans}`, cell - 24), `28px ${sans}`, x + cell / 2, 36, ink, 'center', y + 152))
        })
        y += 152 + tallest + 34
      }
      y += 6
    }
    if (recipe.steps.length) {
      rule()
      recipe.steps.forEach((step, i) => {
        text([`${i + 1}.`], `52px ${serif}`, edge, 48)
        y += text(wrap(step, `34px ${sans}`, room - 80), `34px ${sans}`, edge + 80, 48) + 20
      })
      y += 20
    }
    rule()
    y += text(['made with Cilantro'], `34px ${serif}`, edge, 40, '#2f5a2e')
    return y + edge - 16
  }
  const height = Math.round(paint(false))
  canvas.width = width
  canvas.height = height
  c.fillStyle = '#f8f3e8'
  c.fillRect(0, 0, width, height)
  paint(true)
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
