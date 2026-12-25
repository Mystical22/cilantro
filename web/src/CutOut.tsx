import { useEffect, useRef, useState } from 'react'
import { findDish, type Oval } from './core/cutout'
import { words } from './words'

type Shape = 'dish' | 'oval' | 'all'
const longest = 560

/** Loads a picture file, no bigger than it needs to be. */
export async function openPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, 1100 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } catch {
    throw new Error("That photo couldn't be opened.")
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** True for pictures that are already cut out, like a subject lifted in the Photos app. */
export function isCutOut(photo: HTMLCanvasElement): boolean {
  const { data } = photo.getContext('2d')!.getImageData(0, 0, photo.width, photo.height)
  let clear = 0
  for (let i = 3; i < data.length; i += 40) if (data[i] < 20) clear++
  return clear > data.length / 40 / 20
}

const shrunk = (source: HTMLCanvasElement, x: number, y: number, w: number, h: number, size: number) => {
  const scale = Math.min(1, size / Math.max(w, h)), canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Cuts away the clear space around a picture and turns it into something that can be saved. */
export function save(photo: HTMLCanvasElement): string {
  const { width, height } = photo, { data } = photo.getContext('2d')!.getImageData(0, 0, width, height)
  let left = width, top = height, right = 0, bottom = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] < 12) continue
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
  }
  if (right < left) throw new Error('There is nothing left in that photo.')
  const small = shrunk(photo, left, top, right - left + 1, bottom - top + 1, longest)
  // Safari can't write WebP and hands back a PNG instead, which is fine too.
  return isCutOut(small) ? small.toDataURL('image/webp', 0.86) : small.toDataURL('image/jpeg', 0.84)
}

/** Averages each pixel with its neighbors, twice. */
function soften(mask: Uint8Array, width: number): Float32Array {
  let from = Float32Array.from(mask)
  for (let round = 0; round < 2; round++) {
    from = from.map((v, p) => {
      let sum = 0
      for (const row of [p - width, p, p + width]) for (const q of [row - 1, row, row + 1]) sum += from[q] ?? v
      return sum / 9
    })
  }
  return from
}

/** Cuts the photo to a shape. The second value says whether the dish itself was found. */
function cut(photo: HTMLCanvasElement, oval: Oval, shape: Shape): [HTMLCanvasElement, boolean] {
  if (shape === 'all') return [photo, true]
  const { width, height } = photo
  const mask = document.createElement('canvas')
  let isFound = false
  if (shape === 'dish') {
    const small = shrunk(photo, 0, 0, width, height, 170), k = small.width / width
    const found = findDish(small.getContext('2d')!.getImageData(0, 0, small.width, small.height).data, small.width, small.height,
      { x: oval.x * k, y: oval.y * k, rx: oval.rx * k, ry: oval.ry * k })
    if (found) {
      isFound = true
      mask.width = small.width
      mask.height = small.height
      const c = mask.getContext('2d')!, image = c.createImageData(mask.width, mask.height)
      soften(found, mask.width).forEach((v, i) => { image.data[i * 4 + 3] = v * 255 })
      c.putImageData(image, 0, 0)
    }
  }
  const edge = document.createElement('canvas')
  edge.width = width
  edge.height = height
  const e = edge.getContext('2d', { willReadFrequently: true })!
  if (isFound) {
    // Growing the softened mask and then sharpening it leaves a smooth curve.
    e.imageSmoothingQuality = 'high'
    e.drawImage(mask, 0, 0, width, height)
    const image = e.getImageData(0, 0, width, height)
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = Math.max(0, Math.min(255, (image.data[i] - 140) * 4))
    e.putImageData(image, 0, 0)
  } else {
    e.beginPath()
    e.ellipse(oval.x, oval.y, oval.rx, oval.ry, 0, 0, Math.PI * 2)
    e.fill()
  }
  e.globalCompositeOperation = 'source-in'
  e.drawImage(photo, 0, 0)
  return [edge, isFound || shape === 'oval']
}

/** Lets the user fit an oval around the dish and shows the cut-out as they go. */
export function CutOut({ photo, onChange }: { photo: HTMLCanvasElement; onChange: (result: HTMLCanvasElement) => void }) {
  const [shape, setShape] = useState<Shape>('dish')
  const [oval, setOval] = useState<Oval>({ x: photo.width / 2, y: photo.height / 2, rx: photo.width * 0.48, ry: Math.min(photo.height * 0.48, photo.width * 0.6) })
  const [preview, setPreview] = useState('')
  const [isFound, setIsFound] = useState(true)
  const board = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number; start: Oval; isSizing: boolean } | null>(null)

  useEffect(() => { board.current!.getContext('2d')!.drawImage(photo, 0, 0) }, [photo])
  useEffect(() => {
    const wait = setTimeout(() => {
      const [result, found] = cut(photo, oval, shape)
      setIsFound(found)
      setPreview(shrunk(result, 0, 0, result.width, result.height, 500).toDataURL())
      onChange(result)
    }, 160)
    return () => clearTimeout(wait)
  }, [photo, oval, shape])

  const fit = (o: Oval): Oval => ({
    x: Math.max(0, Math.min(photo.width, o.x)), y: Math.max(0, Math.min(photo.height, o.y)),
    rx: Math.max(photo.width * 0.1, Math.min(photo.width * 0.75, o.rx)), ry: Math.max(photo.height * 0.1, Math.min(photo.height * 0.75, o.ry)),
  })
  const down = (isSizing: boolean) => (e: React.PointerEvent) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, start: oval, isSizing }
  }
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    const scale = photo.width / board.current!.clientWidth, { start, isSizing } = drag.current
    const dx = (e.clientX - drag.current.x) * scale, dy = (e.clientY - drag.current.y) * scale
    setOval(fit(isSizing ? { ...start, rx: start.rx + dx * 1.4, ry: start.ry + dy * 1.4 } : { ...start, x: start.x + dx, y: start.y + dy }))
  }
  const up = () => { drag.current = null }
  const nudge = (isSizing: boolean) => (e: React.KeyboardEvent) => {
    const by = photo.width / 40, [dx, dy] = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key] ?? [0, 0]
    if (!dx && !dy) return
    e.preventDefault()
    setOval(fit(isSizing ? { ...oval, rx: oval.rx + dx, ry: oval.ry + dy } : { ...oval, x: oval.x + dx, y: oval.y + dy }))
  }
  const percent = (v: number, of: number) => `${(v / of) * 100}%`

  return (
    <div className="cutout">
      <div className="stage" style={{ aspectRatio: `${photo.width} / ${photo.height}`, maxWidth: `calc(46dvh * ${photo.width / photo.height})` }}>
        <canvas ref={board} width={photo.width} height={photo.height} className={shape === 'all' ? '' : 'faded'} />
        {preview && shape !== 'all' && <img src={preview} alt="Your cut-out dish" />}
        {shape !== 'all' && (
          <button type="button" className="ring" aria-label="Move the outline with the arrow keys" onPointerDown={down(false)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={nudge(false)}
            style={{ left: percent(oval.x - oval.rx, photo.width), top: percent(oval.y - oval.ry, photo.height), width: percent(oval.rx * 2, photo.width), height: percent(oval.ry * 2, photo.height) }} />
        )}
        {shape !== 'all' && (
          <button type="button" className="grip" aria-label="Resize the outline with the arrow keys" onPointerDown={down(true)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={nudge(true)}
            style={{ left: percent(oval.x + oval.rx * 0.707, photo.width), top: percent(oval.y + oval.ry * 0.707, photo.height) }} />
        )}
      </div>
      <div className="switch" role="group" aria-label="Cut-out">
        {([['dish', words.cutDish], ['oval', 'Oval'], ['all', 'Whole photo']] as const).map(([s, name]) => (
          <button key={s} type="button" aria-pressed={shape === s} onClick={() => setShape(s)}>{name}</button>
        ))}
      </div>
      <p role="status" className="small">{shape === 'all' ? '' : isFound ? words.cutHint : words.cutLost}</p>
    </div>
  )
}
