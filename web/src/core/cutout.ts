/**
 * Lifts a dish out of a photo. Everything happens on the device.
 * The user puts an oval around the dish. Colors outside it are background, colors in the middle are dish,
 * and a minimum cut finds the cleanest line between the two (the GrabCut method).
 */
export interface Oval { x: number; y: number; rx: number; ry: number }
interface Cluster { mean: number[]; spread: number[]; weight: number }

const inOval = (o: Oval, x: number, y: number, scale = 1) => ((x - o.x) / (o.rx * scale)) ** 2 + ((y - o.y) / (o.ry * scale)) ** 2 <= 1

/** Groups colors into a few typical ones. */
function clusters(colors: Float32Array, picks: number[], count = 5): Cluster[] {
  const step = Math.max(1, Math.floor(picks.length / 3000))
  const sample = picks.filter((_, i) => i % step === 0)
  const byLight = [...sample].sort((a, b) => colors[a * 3] - colors[b * 3])
  let means = Array.from({ length: count }, (_, k) => {
    const p = byLight[Math.floor(((k + 0.5) / count) * byLight.length)]
    return [colors[p * 3], colors[p * 3 + 1], colors[p * 3 + 2]]
  })
  let groups: number[][] = []
  for (let round = 0; round < 8; round++) {
    groups = means.map(() => [])
    for (const p of sample) {
      let best = 0, least = Infinity
      means.forEach((m, k) => {
        const d = (colors[p * 3] - m[0]) ** 2 + (colors[p * 3 + 1] - m[1]) ** 2 + (colors[p * 3 + 2] - m[2]) ** 2
        if (d < least) { least = d; best = k }
      })
      groups[best].push(p)
    }
    means = groups.map((g, k) => g.length ? [0, 1, 2].map((c) => g.reduce((s, p) => s + colors[p * 3 + c], 0) / g.length) : means[k])
  }
  return groups.map((g, k) => ({
    mean: means[k],
    spread: [0, 1, 2].map((c) => 12 + g.reduce((s, p) => s + (colors[p * 3 + c] - means[k][c]) ** 2, 0) / Math.max(1, g.length)),
    weight: g.length / sample.length,
  })).filter((c) => c.weight > 0)
}

/** How badly a color fits a set of clusters. */
function misfit(set: Cluster[], colors: Float32Array, p: number): number {
  let likely = 1e-12
  for (const { mean, spread, weight } of set) {
    let d = 0
    for (let c = 0; c < 3; c++) d += (colors[p * 3 + c] - mean[c]) ** 2 / spread[c]
    likely += (weight * Math.exp(-d / 2)) / Math.sqrt(spread[0] * spread[1] * spread[2])
  }
  return -Math.log(likely)
}

/** Dinic's max flow on a grid. Returns which pixels stay connected to the dish side. */
function minCut(n: number, dish: Float32Array, back: Float32Array, links: { a: number; b: number; w: number }[]): Uint8Array {
  const source = n, sink = n + 1, edges = (n * 2 + links.length) * 2
  const to = new Int32Array(edges), room = new Float32Array(edges), next = new Int32Array(edges), first = new Int32Array(n + 2).fill(-1)
  let count = 0
  const add = (a: number, b: number, w: number, reverse: number) => {
    to[count] = b; room[count] = w; next[count] = first[a]; first[a] = count++
    to[count] = a; room[count] = reverse; next[count] = first[b]; first[b] = count++
  }
  for (let p = 0; p < n; p++) {
    const shared = Math.min(dish[p], back[p])
    add(source, p, dish[p] - shared, 0)
    add(p, sink, back[p] - shared, 0)
  }
  for (const { a, b, w } of links) add(a, b, w, w)

  const level = new Int32Array(n + 2), at = new Int32Array(n + 2), queue = new Int32Array(n + 2), path = new Int32Array(n + 2)
  const small = 1e-4
  for (;;) {
    level.fill(-1); level[source] = 0; queue[0] = source
    for (let head = 0, tail = 1; head < tail; head++) {
      const u = queue[head]
      for (let e = first[u]; e >= 0; e = next[e]) if (room[e] > small && level[to[e]] < 0) { level[to[e]] = level[u] + 1; queue[tail++] = to[e] }
    }
    if (level[sink] < 0) break
    at.set(first)
    let u = source, depth = 0
    for (;;) {
      if (u === sink) {
        let flow = Infinity, cut = 0
        for (let i = 0; i < depth; i++) if (room[path[i]] < flow) { flow = room[path[i]]; cut = i }
        for (let i = 0; i < depth; i++) { room[path[i]] -= flow; room[path[i] ^ 1] += flow }
        depth = cut
        u = to[path[cut] ^ 1]
        continue
      }
      let e = at[u]
      while (e >= 0 && !(room[e] > small && level[to[e]] === level[u] + 1)) e = next[e]
      at[u] = e
      if (e >= 0) { path[depth++] = e; u = to[e] }
      else if (u === source) break
      else { level[u] = -1; u = to[path[--depth] ^ 1] }
    }
  }
  return Uint8Array.from({ length: n }, (_, p) => (level[p] >= 0 ? 1 : 0))
}

/** Keeps the piece in the middle and fills its holes, since a dish is one solid thing. */
function solid(mask: Uint8Array, width: number, height: number, start: number): Uint8Array {
  const flood = (seeds: number[], value: number) => {
    const seen = new Uint8Array(mask.length), stack = seeds.filter((p) => mask[p] === value)
    for (const p of stack) seen[p] = 1
    while (stack.length) {
      const p = stack.pop()!, x = p % width
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (q >= 0 && q < mask.length && !seen[q] && mask[q] === value) { seen[q] = 1; stack.push(q) }
      }
    }
    return seen
  }
  const border: number[] = []
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x)
  for (let y = 0; y < height; y++) border.push(y * width, y * width + width - 1)
  const piece = flood([start], 1)
  mask = piece
  const outside = flood(border, 0)
  return outside.map((v) => 1 - v) as Uint8Array
}

/** Rounds off bites and gaps up to twice the reach. Plates, bowls and pans don't have any. */
function smooth(mask: Uint8Array, width: number, height: number, reach: number): Uint8Array {
  const disc: [number, number][] = []
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) if (x * x + y * y <= reach * reach) disc.push([x, y])
  // Room around the edge, so shapes touching the border keep their shape.
  const w = width + reach * 2, h = height + reach * 2
  const grown = new Uint8Array(w * h), shrunk = new Uint8Array(mask.length)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = y * width + x
    if (!mask[p]) continue
    const isInside = x > 0 && x < width - 1 && y > 0 && y < height - 1 && mask[p - 1] && mask[p + 1] && mask[p - width] && mask[p + width]
    if (isInside) grown[(y + reach) * w + x + reach] = 1
    else for (const [dx, dy] of disc) grown[(y + reach + dy) * w + x + reach + dx] = 1
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    shrunk[y * width + x] = grown[(y + reach) * w + x + reach] && disc.every(([dx, dy]) => grown[(y + reach + dy) * w + x + reach + dx]) ? 1 : 0
  }
  return shrunk
}

/**
 * Returns how much of each pixel belongs to the dish, 0 or 1. `pixels` is RGBA and small, around 150 wide.
 * Null means no clear edge was found.
 */
export function findDish(pixels: Uint8ClampedArray, width: number, height: number, oval: Oval): Uint8Array | null {
  const n = width * height
  const colors = new Float32Array(n * 3)
  for (let p = 0; p < n; p++) {
    const r = pixels[p * 4], g = pixels[p * 4 + 1], b = pixels[p * 4 + 2]
    // Brightness counts for less, so a shadow on the table is still table.
    colors[p * 3] = (r * 0.3 + g * 0.59 + b * 0.11) * 0.7
    colors[p * 3 + 1] = (r - g) * 0.9
    colors[p * 3 + 2] = ((r + g) / 2 - b) * 0.9
  }
  const at = (p: number, scale: number) => inOval(oval, p % width, Math.floor(p / width), scale)
  const isBack = Uint8Array.from({ length: n }, (_, p) => (at(p, 1) ? 0 : 1)), isDish = Uint8Array.from({ length: n }, (_, p) => (at(p, 0.6) ? 1 : 0))
  const difference = (a: number, b: number) => (colors[a * 3] - colors[b * 3]) ** 2 + (colors[a * 3 + 1] - colors[b * 3 + 1]) ** 2 + (colors[a * 3 + 2] - colors[b * 3 + 2]) ** 2
  const pairs: [number, number, number][] = []
  for (let p = 0; p < n; p++) {
    const x = p % width, y = Math.floor(p / width)
    if (x + 1 < width) pairs.push([p, p + 1, 1])
    if (y + 1 < height) pairs.push([p, p + width, 1])
    if (x + 1 < width && y + 1 < height) pairs.push([p, p + width + 1, 0.7])
    if (x > 0 && y + 1 < height) pairs.push([p, p + width - 1, 0.7])
  }
  const usual = pairs.reduce((s, [a, b]) => s + difference(a, b), 0) / pairs.length || 1
  const links = pairs.map(([a, b, w]) => ({ a, b, w: 24 * w * Math.exp(-difference(a, b) / (2 * usual)) + 0.4 }))

  let mask = Uint8Array.from(isBack, (v) => 1 - v)
  const sure = 1e4
  for (let round = 0; round < 3; round++) {
    const inside: number[] = [], outside: number[] = []
    for (let p = 0; p < n; p++) (mask[p] ? inside : outside).push(p)
    if (inside.length < 50 || outside.length < 50) return null
    const dishColors = clusters(colors, inside), backColors = clusters(colors, outside)
    const dish = new Float32Array(n), back = new Float32Array(n)
    for (let p = 0; p < n; p++) {
      if (isBack[p]) back[p] = sure
      else if (isDish[p]) dish[p] = sure
      else {
        const a = misfit(backColors, colors, p), b = misfit(dishColors, colors, p), least = Math.min(a, b)
        // Leans towards dish near the middle and towards table near the outline.
        const lean = 5 * (1 - Math.hypot((p % width - oval.x) / oval.rx, (Math.floor(p / width) - oval.y) / oval.ry))
        dish[p] = a - least + Math.max(0, lean)
        back[p] = b - least
      }
    }
    mask = minCut(n, dish, back, links) as typeof mask
  }
  mask = solid(mask, width, height, Math.round(oval.y) * width + Math.round(oval.x)) as typeof mask
  mask = smooth(mask, width, height, Math.round(Math.min(oval.rx, oval.ry) * 0.28)) as typeof mask
  const area = mask.reduce((s, v) => s + v, 0)
  return area > Math.PI * oval.rx * oval.ry * 0.4 ? mask : null
}
