import { gouache } from './brush.js'
import { paintDish, type Subject } from './dish'

const size = 480
const paintings = new Map<string, Promise<string>>()
let queue: Promise<unknown> = Promise.resolve()

/** Paints a dish in the browser and returns an address for the picture. Each one is only painted once per visit. */
export function painting(subject: Subject): Promise<string> {
  const key = JSON.stringify([subject.id, subject.look, subject.title, subject.ingredients, subject.vibes])
  let made = paintings.get(key)
  if (!made) {
    // One at a time, with a pause in between, so the page stays quick.
    made = queue.then(() => new Promise((done) => setTimeout(done))).then(() => paint(subject))
    queue = made.catch(() => {})
    paintings.set(key, made)
  }
  return made
}

async function paint(subject: Subject): Promise<string> {
  const image = new Image()
  image.src = `data:image/svg+xml,${encodeURIComponent(gouache(paintDish(subject), 1 + (subject.title.length + subject.look) % 9, size))}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0, size, size)

  // Cut away the empty space, so it sits like the other drawings.
  const { data } = c.getImageData(0, 0, size, size)
  let left = size, top = size, right = 0, bottom = 0
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (data[(y * size + x) * 4 + 3] < 12) continue
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
  }
  if (right <= left) throw new Error('The painting came out empty.')
  const cut = document.createElement('canvas')
  cut.width = right - left + 1
  cut.height = bottom - top + 1
  cut.getContext('2d')!.drawImage(canvas, -left, -top)
  const blob = await new Promise<Blob | null>((done) => cut.toBlob(done))
  if (!blob) throw new Error("The painting couldn't be saved.")
  return URL.createObjectURL(blob)
}
