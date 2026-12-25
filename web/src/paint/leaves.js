// Cilantro for the page itself: the border of a button, and the sprig that grows while Cilantro opens.
import { frond, G, L } from './brush.js'

const greens = [['#5d9e45', '#2f6b32'], ['#3f7f38', '#22552a'], ['#7bb35a', '#3f7f38'], ['#4d8f3d', '#2a6030']]

/** Leaves all the way around a box, each pointing outwards. The picture is `edge` bigger on every side. */
export function garland(width, height, edge) {
  const around = 2 * (width + height), count = Math.round(around / 17)
  const leaves = Array.from({ length: count }, (_, i) => {
    let at = (i + 0.5) * around / count
    const lean = ((i * 53) % 60) - 30, size = 11 + ((i * 7) % 5) * 0.9, [a, b] = greens[(i * 3 + (i >> 2)) % 4]
    const place = (x, y, turn) => frond(edge + x, edge + y, size, turn + lean, a, b)
    if (at < width) return place(at, 1, 0)
    if ((at -= width) < height) return place(width - 1, at, 90)
    if ((at -= height) < width) return place(width - at, height - 1, 180)
    return place(1, height - (at - width), 270)
  })
  const stem = L(`M${edge} ${edge}h${width}v${height}h${-width}z`, '#4d8f3d', 2)
  const w = width + edge * 2, h = height + edge * 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${stem}${leaves.join('')}</svg>`
}

/** The cilantro from the drawings, in parts so that it can grow: stems first, then a leaf at a time. */
export function sprig() {
  const stems = ['M98 194C100 150 100 110 102 62', 'M100 150C84 138 72 130 58 128', 'M100 134C118 122 130 116 144 114', 'M101 100C88 88 76 82 64 78', 'M102 88C114 76 124 66 134 60']
  const leaves = [[56, 128, 34, -58, '#2f6b32', '#1c4a25'], [146, 114, 36, 56, '#3f7f38', '#22552a'], [60, 76, 36, -42, '#4d8f3d', '#2a6030'], [136, 58, 36, 36, '#2b6430', '#1a4423'], [102, 56, 42, 0, '#5d9e45', '#2f6b32']]
  return '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + stems.map((d, i) => L(d, '#5f8f3c', 5, `pathLength="1" class="stem" style="animation-delay:${i * 90}ms"`)).join('')
    + leaves.map(([x, y, s, turn, a, b], i) => `<g class="leaf" style="transform-origin:${x}px ${y}px;animation-delay:${220 + i * 110}ms">${G(frond(0, 0, s, turn, a, b), `translate(${x} ${y})`)}</g>`).join('')
    + '</svg>'
}
