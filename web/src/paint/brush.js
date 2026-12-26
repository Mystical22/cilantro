// The brushes behind every picture: shapes, crockery and the gouache finish.
// art/draw.js uses them for the drawings that come with the app, dish.ts for the ones it paints itself.
let seed = 7
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + v * (b - a) }
/** @param {number} n @param {(i: number) => string} f */
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
export const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
export const L = (d, color, w = 3, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
export const E = (x, y, rx, ry, fill, rot = 0, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${rot} ${x} ${y})" ${more}/>`
export const C = (x, y, r, fill, more) => E(x, y, r, r, fill, 0, more)
export const R = (x, y, w, h, fill, r = 4, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
export const G = (s, t) => `<g transform="${t}">${s}</g>`
export const T = (s, x, y, size, fill, more = '') => `<text x="${x}" y="${y}" font-family="Georgia" font-weight="bold" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${s}</text>`
/** Points scattered evenly in a circle.
 * @param {number} n @param {number} r @param {(x: number, y: number, i: number) => string} f */
export const dots = (n, r, f, x = 100, y = 100) => many(n, (i) => { const a = i * 2.4 + rnd(.5), d = r * Math.sqrt((i + .5) / n); return f(x + d * Math.cos(a), y + d * Math.sin(a), i) })

/** The edge of a cilantro leaf that is s long, from the lower left round to the lower right. It grows from 0, 0. */
export const frondEdge = (s) => Array.from({ length: 61 }, (_, i) => {
  const t = -1 + i / 30
  const lobe = .52 + .48 * Math.pow(Math.abs(Math.cos(t * Math.PI * 1.5)), .55)
  const tooth = i % 4 < 2 ? 1 : .86
  const r = s * lobe * tooth * (1 - .16 * Math.abs(t)), an = t * 2 - Math.PI / 2
  return [r * Math.cos(an), r * Math.sin(an)]
})
const frondVeins = (s, b) => [-1.3, -.65, 0, .65, 1.3].map((v) => L(`M0 ${s * .12}L${s * .66 * Math.sin(v)} ${-s * .66 * Math.cos(v)}`, b, s * .035, 'opacity=".55"')).join('')

/** One cilantro leaf: a fan of three lobes with little teeth. */
export function frond(x, y, s, rot, a, b = a) {
  const pts = frondEdge(s).map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`)
  const veins = frondVeins(s, b)
  return G(P(`M0 ${s * .22}L${pts.join('L')}Z`, a, `stroke="${a}" stroke-width="${s * .06}" stroke-linejoin="round"`) + veins, `translate(${x} ${y}) rotate(${rot})`)
}

/**
 * The same leaf cut into slices like a pie, fanning out from the stem. Each slice covers its true part of the leaf.
 * @param {number} s @param {{ part: number, color: string }[]} slices
 */
export function frondPie(s, slices) {
  const edge = frondEdge(s), area = [0]
  for (let i = 1; i < edge.length; i++) area.push(area[i - 1] + (edge[i - 1][0] * edge[i][1] - edge[i - 1][1] * edge[i][0]) / 2)
  const spot = (part) => {
    const want = Math.min(1, part) * area[60], i = Math.min(60, Math.max(1, area.findIndex((a) => a >= want - 1e-9))), f = (want - area[i - 1]) / (area[i] - area[i - 1])
    return { i, at: [0, 1].map((k) => edge[i - 1][k] + (edge[i][k] - edge[i - 1][k]) * f) }
  }
  const line = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')
  let done = 0
  const cuts = []
  const painted = slices.map(({ part, color }) => {
    const from = spot(done), to = spot(done += part)
    if (done < 1 - 1e-9) cuts.push(to.at)
    // Painted a bit past the edge: the mask below cuts the leaf out, with its soft teeth and a gap between slices.
    return P(`M0 0L${line([from.at, ...edge.slice(from.i, to.i), to.at].map((p) => p.map((n) => n * 1.3)))}Z`, color)
  }).join('')
  const shape = P(`M0 0L${line(edge)}Z`, '#fff', `stroke="#fff" stroke-width="${s * .06}" stroke-linejoin="round"`)
    + cuts.map((c) => L(`M0 0L${line([c.map((n) => n * 1.1)])}`, '#000', s * .03)).join('')
  return `<mask id="leaf" maskUnits="userSpaceOnUse" x="${-s * 1.2}" y="${-s * 1.2}" width="${s * 2.4}" height="${s * 2.4}">${shape}</mask><g mask="url(#leaf)">${painted}${frondVeins(s, '#2b2a2266')}</g>`
}
export const leaf = (x, y, w, h, rot, a, b) => G(P(`M0 ${h / 2}C${w * .7} ${h * .2} ${w * .5} ${-h * .4} 0 ${-h / 2}C${-w * .5} ${-h * .4} ${-w * .7} ${h * .2} 0 ${h / 2}`, a) + L(`M0 ${h / 2}L0 ${-h * .36}`, b, 2.5), `translate(${x} ${y}) rotate(${rot})`)

export const plate = (rim, inside = '#f7f1e2') => C(100, 100, 92, rim) + C(100, 100, 92, 'none', 'stroke="#0002" stroke-width="3"') + C(100, 100, 70, inside)
export const bowl = (rim, inside, dark = '#0003') => C(100, 100, 90, rim) + C(100, 100, 77, dark) + C(100, 100, 75, inside)
export const bottle = (body, cap, label, extra = '') => R(84, 14, 32, 26, cap, 5) + P('M88 38L112 38C112 62 140 66 142 92L144 178C144 188 138 191 130 191L70 191C62 191 56 188 56 178L58 92C60 66 88 62 88 38Z', body) + R(57, 104, 86, 52, label, 1) + L('M68 96C70 84 78 78 84 70', '#fff8', 5) + extra
export const jar = (body, lid, label, extra = '') => R(48, 22, 104, 30, lid, 6) + many(9, (i) => L(`M${56 + i * 11} 26L${56 + i * 11} 48`, '#0002', 2)) + P('M50 52L150 52C160 62 162 72 162 84L160 172C160 184 152 188 142 188L58 188C48 188 40 184 40 172L38 84C38 72 40 62 50 52Z', body) + R(39, 88, 122, 62, label, 1) + extra + L('M52 66L50 80', '#fff9', 6)
export const bag = (body, band, extra = '') => P('M50 34L150 34L158 180C158 188 152 191 146 191L54 191C48 191 42 188 42 180Z', body) + P('M50 34L58 16L144 16L150 34Z', band) + L('M52 36L149 36', '#0002', 3) + extra
export const wheat = (x, y, c) => L(`M${x} ${y + 30}L${x} ${y - 22}`, c, 3) + many(4, (i) => leaf(x - 8, y + 14 - i * 11, 8, 15, -35, c, c) + leaf(x + 8, y + 14 - i * 11, 8, 15, 35, c, c))
export const slice = (r, skin, flesh, seed) => C(0, 0, r, skin) + C(0, 0, r * .86, flesh) + many(6, (i) => G(E(0, -r * .45, r * .07, r * .17, seed), `rotate(${i * 60})`))
export const citrus = (x, y, r, skin, pith, flesh) => C(x, y, r, skin) + C(x, y, r * .88, pith) + many(8, (i) => G(P(`M0 ${-r * .08}L${r * .27} ${-r * .68}Q0 ${-r * .86} ${-r * .27} ${-r * .68}Z`, flesh, `stroke="${flesh}" stroke-width="3" stroke-linejoin="round"`), `translate(${x} ${y}) rotate(${i * 45 + 10})`))
export const tom = (x, y, r) => E(x, y, r * 1.06, r * .96, '#d23f28') + E(x - r * .3, y + r * .25, r * .6, r * .55, '#e2563a', 20) + E(x - r * .42, y - r * .3, r * .12, r * .26, '#f6b3a0', 40) + many(5, (i) => leaf(x + r * .3 * Math.sin(i * 1.26), y - r * .72 + r * -.2 * Math.cos(i * 1.26), r * .2, r * .62, i * 72, '#3a6d31', '#24512b'))
export const fried = (x, y, s) => G(P('M0 -40C22 -46 44 -30 42 -8C58 8 38 38 14 36C-8 50 -42 36 -40 10C-54 -14 -26 -42 0 -40Z', '#fffaf0', 'stroke="#e9d3a4" stroke-width="3"') + C(-2, -2, 17, '#f1a724') + E(-7, -8, 5, 3, '#fbd779', -30), `translate(${x} ${y}) scale(${s})`)
export const bits = (n, r, colors, w = 9) => dots(n, r, (x, y, i) => R(x - w / 2, y - w / 2, w, w, colors[i % colors.length], 2, `transform="rotate(${rnd(90)} ${x} ${y})"`))
export const strands = (n, a, b, r = 62) => many(n, (i) => { const q = rnd(6.28), w = rnd(.8, 2.4), d = rnd(.35, 1) * r; return L(`M${100 + d * Math.cos(q)} ${100 + d * Math.sin(q)}Q${100 + rnd(-r, r) * .8} ${100 + rnd(-r, r) * .8} ${100 + d * Math.cos(q + w)} ${100 + d * Math.sin(q + w)}`, i % 3 ? a : b, 6) })
export const cookie = (x, y, r, c, chip) => C(x, y, r, c) + E(x - r * .2, y - r * .2, r * .7, r * .6, '#fff2') + dots(9, r * .75, (a, b) => E(a, b, r * .13, r * .1, chip, rnd(90)), x, y)
export const carrot = (x, y, s, rot) => G(P('M-20 -46C-8 -56 10 -56 20 -46C24 -10 10 44 0 74C-10 44 -24 -10 -20 -46Z', '#e67a2a') + L('M-16 -24L-4 -20M16 -8L4 -4M-10 10L-1 13M8 28L1 30', '#b9551a', 3) + frond(-12, -66, 26, -28, '#4c8a3a', '#2c5d2b') + frond(12, -66, 26, 28, '#3f7a35', '#24512b') + frond(0, -72, 28, 0, '#5b9a44', '#2c5d2b'), `translate(${x} ${y}) rotate(${rot}) scale(${s})`)


/** Starts the scatter from a known place, so the same recipe always gets the same picture. */
export const reseed = (n) => { seed = (Math.abs(Math.floor(n)) % 2147483646) + 1 }

/** Finishes a drawing with paper grain, dry brush speckles and slightly rough edges, like gouache.
 * It's 216 wide and as tall as you say. */
export const gouache = (drawing, i, size = 480, tall = 216) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size * tall / 216}" viewBox="-8 -8 216 ${tall}"><filter id="p${i}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="${i}" result="w"/>
<feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="s"/>
<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="${i + 90}" result="g"/>
<feColorMatrix in="g" values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .88  0 0 0 5 -3" result="light"/>
<feColorMatrix in="g" values="0 0 0 0 .16  0 0 0 0 .1  0 0 0 0 .08  0 4.5 0 0 -2.75" result="dark"/>
<feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="2" seed="${i + 40}" result="b"/>
<feColorMatrix in="b" values="0 0 0 0 .12  0 0 0 0 .08  0 0 0 0 .1  0 2.2 0 0 -1.05" result="wash"/>
<feComponentTransfer in="light" result="l"><feFuncA type="linear" slope=".34"/></feComponentTransfer>
<feComponentTransfer in="dark" result="d"><feFuncA type="linear" slope=".22"/></feComponentTransfer>
<feComponentTransfer in="wash" result="ws"><feFuncA type="linear" slope=".3"/></feComponentTransfer>
<feMerge result="m"><feMergeNode in="s"/><feMergeNode in="ws"/><feMergeNode in="d"/><feMergeNode in="l"/></feMerge>
<feComposite in="m" in2="s" operator="in"/></filter><g filter="url(#p${i})">${drawing}</g></svg>`
