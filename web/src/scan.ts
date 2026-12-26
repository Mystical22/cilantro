import core from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import english from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import { findColumns, joinLines, type Line, type Word } from './core/scan'

/**
 * Reads the words in pictures of a recipe, on this device. The reader is a few MB,
 * so it's only fetched the first time someone adds a picture.
 */
export async function readPictures(files: File[], onProgress: (part: number) => void): Promise<string> {
  const pictures = []
  for (const file of files) pictures.push(await prepare(file))
  let done = 0
  const { createWorker } = await import('tesseract.js')
  // It never answers when it can't start, so its error is raced against it.
  let fail = (_: Error) => {}
  const failed = new Promise<never>((_, reject) => { fail = reject })
  failed.catch(() => {})
  const reader = await Promise.race([failed, createWorker('eng', 1, {
    workerPath, corePath: core, workerBlobURL: false, cacheMethod: 'none',
    // It adds "/eng.traineddata.gz" to this, which the "?" keeps out of the way.
    langPath: `${english}?file=`,
    logger: (m) => { if (m.status === 'recognizing text') onProgress(Math.min(0.99, (done + m.progress) / pictures.length)) },
    errorHandler: () => fail(new Error("The picture reader couldn't start. Check your connection and try again.")),
  })])
  try {
    const read = async (picture: HTMLCanvasElement, rotateAuto = false) => {
      const { data } = await reader.recognize(picture, { rotateAuto }, { text: false, blocks: true })
      const word = (w: { text: string; confidence: number; bbox: Omit<Word, 'text' | 'sureness'> }): Word => ({ text: w.text, ...w.bbox, sureness: w.confidence })
      const blocks = (data.blocks ?? []).map((b) => b.paragraphs.flatMap((p) => p.lines).map((l): Line => ({ ...word(l), words: l.words.map(word) })))
      return { blocks, turn: data.rotateRadians ?? 0 }
    }
    const pages: string[] = []
    for (const picture of pictures) {
      let { blocks, turn } = await read(picture, true)
      if (findColumns(blocks.flat())) {
        // Straight first, then one column at a time.
        const straight = part(picture, 0, 0, picture.width, picture.height, turn)
        blocks = (await read(straight)).blocks
        const columns = findColumns(blocks.flat())
        if (columns) {
          const { x, top } = columns, from = Math.max(0, top - 12), { width, height } = straight
          blocks = [
            ...blocks.map((b) => b.filter((l) => l.y1 < top)),
            ...(await read(part(straight, 0, from, x, height - from))).blocks,
            ...(await read(part(straight, x, from, width - x, height - from))).blocks,
          ]
        }
      }
      pages.push(joinLines(blocks.filter((b) => b.length)))
      done++
    }
    return pages.filter(Boolean).join('\n')
  } finally {
    await reader.terminate()
  }
}

/** Cuts a part out of a picture, turned if it's crooked. */
function part(from: HTMLCanvasElement, x: number, y: number, width: number, height: number, turn = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.translate(canvas.width / 2, canvas.height / 2)
  c.rotate(turn)
  c.drawImage(from, -canvas.width / 2 - x, -canvas.height / 2 - y)
  return canvas
}

/** Takes shadows off a photo: every spot is compared with how bright the paper is around it. */
function evenOut(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D, pixels: ImageData) {
  const { data } = pixels, small = document.createElement('canvas')
  small.width = Math.max(1, Math.round(canvas.width / 48))
  small.height = Math.max(1, Math.round(canvas.height / 48))
  const s = small.getContext('2d')!
  s.imageSmoothingQuality = 'high'
  s.drawImage(canvas, 0, 0, small.width, small.height)
  c.imageSmoothingQuality = 'high'
  c.drawImage(small, 0, 0, canvas.width, canvas.height)
  const paper = c.getImageData(0, 0, canvas.width, canvas.height).data
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = Math.min(255, (data[i] / Math.max(paper[i], 24)) * 235)
  }
  c.putImageData(pixels, 0, 0)
}

/** Black words on white, big enough to read. Dark mode screenshots are turned around. */
async function prepare(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const longest = Math.max(image.naturalWidth, image.naturalHeight)
    const scale = Math.min(2, 2600 / longest)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const c = canvas.getContext('2d', { willReadFrequently: true })!
    c.fillStyle = '#fff'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.drawImage(image, 0, 0, canvas.width, canvas.height)
    const pixels = c.getImageData(0, 0, canvas.width, canvas.height), { data } = pixels
    let light = 0
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11
      data[i] = data[i + 1] = data[i + 2] = gray
      light += gray
    }
    if (light / (data.length / 4) < 110) for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255 - data[i]
    c.putImageData(pixels, 0, 0)
    evenOut(canvas, c, pixels)
    return canvas
  } catch {
    throw new Error("That picture couldn't be opened. Try a screenshot of it instead.")
  } finally {
    URL.revokeObjectURL(url)
  }
}
