import type { Share } from './core/nutrition'

/** The leaf's round teeth: how far along a lobe, how far to its side, and how big. The stem is at 0, 0. */
const teeth = [[0.9, 0, 0.1], [0.82, 0.15, 0.1], [0.82, -0.15, 0.1], [0.66, 0.26, 0.1], [0.66, -0.26, 0.1], [0.47, 0.25, 0.09], [0.47, -0.25, 0.09]]
/** Three lobes, each leaning this many degrees from straight up, and their length. */
const lobes = [[-73, 0.92], [0, 1], [73, 0.92]]
const reach = 102.5, steps = 1120, size = 150

const discs = lobes.flatMap(([lean, long]) => {
  const a = lean * Math.PI / 180
  return teeth.map(([along, side, r]) => ({ x: (along * Math.sin(a) + side * Math.cos(a)) * long, y: (along * Math.cos(a) - side * Math.sin(a)) * long, r: r * long }))
})

/** The edge of the leaf, followed from the lower left round to the lower right. */
const edge = Array.from({ length: steps + 1 }, (_, i) => {
  const a = (-reach + 2 * reach * i / steps) * Math.PI / 180, x = Math.sin(a), y = Math.cos(a)
  const far = discs.map((d) => {
    const along = d.x * x + d.y * y, off = d.r ** 2 - (d.x ** 2 + d.y ** 2 - along ** 2)
    return off < 0 ? 0 : along + Math.sqrt(off)
  })
  const r = Math.max(0.3, ...far)
  return { x: x * r * size, y: -y * r * size, r }
})

/** How much of the leaf lies before each point, so a slice covers its true share of the leaf. */
const before = [0]
for (let i = 1; i <= steps; i++) before.push(before[i - 1] + edge[i - 1].r * edge[i].r)
const pointAt = (share: number) => before.findIndex((b) => b >= share * before[steps] - 1e-9)
const at = (p: { x: number; y: number }) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

const veins = lobes.map(([lean, long]) => {
  const line = (along: number, side: number) => {
    const a = lean * Math.PI / 180
    return at({ x: (along * Math.sin(a) + side * Math.cos(a)) * long * size, y: -(along * Math.cos(a) - side * Math.sin(a)) * long * size })
  }
  return `M0 0L${line(0.84, 0)}M${line(0.3, 0)}L${line(0.56, 0.24)}M${line(0.3, 0)}L${line(0.56, -0.24)}M${line(0.52, 0)}L${line(0.74, 0.14)}M${line(0.52, 0)}L${line(0.74, -0.14)}`
}).join('')

/** A pie chart shaped like a cilantro leaf: the slices fan out from the stem. */
export function LeafPie({ shares }: { shares: Share[] }) {
  let done = 0
  const slices = shares.filter((s) => s.percent > 0).map((s) => {
    const from = pointAt(done), to = pointAt(Math.min(1, done + s.part)), middle = pointAt(done + s.part / 2)
    done += s.part
    const { x, y } = edge[middle]
    return { ...s, path: `M0 0L${edge.slice(from, to + 1).map(at).join('L')}Z`, x: x * 0.62, y: y * 0.62 }
  })
  return (
    <figure className="leaf-pie">
      <svg viewBox="-152 -154 304 236" role="img" aria-label={shares.map((s) => `${s.name} ${s.percent}%`).join(', ')}>
        <path className="stem" d="M0 -4C3 24 -5 48 2 76" />
        {slices.map((s) => <path key={s.name} className={`slice ${s.name}`} d={s.path}><title>{`${s.name} ${s.percent}%`}</title></path>)}
        <path className="veins" d={veins} />
        {slices.filter((s) => s.percent >= 12).map((s) => <text key={s.name} className={s.name} x={s.x} y={s.y}>{s.percent}%</text>)}
      </svg>
      <ul>{shares.map((s) => <li key={s.name}><i className={s.name} /><span>{s.name}</span><b>{s.percent}%</b></li>)}</ul>
    </figure>
  )
}
