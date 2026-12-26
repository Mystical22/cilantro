// The sprig that grows while Cilantro opens.
import { frond, G, L } from './brush.js'

/** The cilantro from the drawings, in parts so that it can grow: stems first, then a leaf at a time. */
export function sprig() {
  const stems = ['M98 194C100 150 100 110 102 62', 'M100 150C84 138 72 130 58 128', 'M100 134C118 122 130 116 144 114', 'M101 100C88 88 76 82 64 78', 'M102 88C114 76 124 66 134 60']
  const leaves = [[56, 128, 34, -58, '#2f6b32', '#1c4a25'], [146, 114, 36, 56, '#3f7f38', '#22552a'], [60, 76, 36, -42, '#4d8f3d', '#2a6030'], [136, 58, 36, 36, '#2b6430', '#1a4423'], [102, 56, 42, 0, '#5d9e45', '#2f6b32']]
  return '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + stems.map((d, i) => L(d, '#5f8f3c', 5, `pathLength="1" class="stem" style="animation-delay:${i * 90}ms"`)).join('')
    + leaves.map(([x, y, s, turn, a, b], i) => `<g class="leaf" style="transform-origin:${x}px ${y}px;animation-delay:${220 + i * 110}ms">${G(frond(0, 0, s, turn, a, b), `translate(${x} ${y})`)}</g>`).join('')
    + '</svg>'
}

/** One loose leaf, for the little celebrations. */
export const leaf = (turn = 0) => `<svg viewBox="0 0 60 60" aria-hidden="true">${G(frond(0, 0, 40, turn, '#4d8f3d', '#2a6030'), 'translate(30 46)')}</svg>`
