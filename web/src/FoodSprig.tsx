import { useMemo } from 'react'
import { groups, type Group, type Summary } from './core/nutrition'
import { frond, G, gouache, L } from './paint/brush.js'

/** Where each leaf grows, how it leans, its two greens, and where its label goes. The same places as in the logo. */
const leaves: Record<Group, { x: number; y: number; turn: number; greens: [string, string]; label: [number, number] }> = {
  veggies: { x: 142, y: 192, turn: 54, greens: ['#3f7f38', '#22552a'], label: [160, 230] },
  protein: { x: 58, y: 198, turn: -54, greens: ['#2f6b32', '#1c4a25'], label: [40, 235] },
  grains: { x: 140, y: 88, turn: 50, greens: ['#2b6430', '#1a4423'], label: [161, 124] },
  fruit: { x: 61, y: 92, turn: -50, greens: ['#4d8f3d', '#2a6030'], label: [39, 127] },
  dairy: { x: 101, y: 66, turn: 0, greens: ['#5d9e45', '#2f6b32'], label: [101, -20] },
}
const twigs = ['M97 262C102 214 97 150 101 68', 'M99 232C90 214 76 204 58 198', 'M99 222C108 206 124 196 142 192', 'M99 132C92 112 78 98 61 92', 'M99 124C106 106 122 94 140 88']
const full = 43, wide = 216, tall = 280

/** A painted sprig with a leaf for each food group. A leaf fills its pale outline once every meal has had that food. */
export function FoodSprig({ meals, had }: Pick<Summary, 'meals' | 'had'>) {
  const picture = useMemo(() => {
    const painted = twigs.map((d, i) => L(d, '#5f8f3c', i ? 4 : 5)).join('') + (Object.keys(leaves) as Group[]).map((g) => {
      const { x, y, turn, greens } = leaves[g]
      return G(frond(0, 0, full, turn, '#d3deb9', '#a9bb88') + (had[g] ? frond(0, 0, full * Math.sqrt(had[g] / meals), turn, ...greens) : ''), `translate(${x} ${y})`)
    }).join('')
    return `data:image/svg+xml,${encodeURIComponent(gouache(painted, 4, wide * 3, tall))}`
  }, [meals, had.veggies, had.fruit, had.grains, had.protein, had.dairy])
  return (
    <div className="sprig">
      <img src={picture} alt="" />
      <ul>{groups.map((g) => (
        <li key={g} style={{ left: `${(leaves[g].label[0] + 8) / wide * 100}%`, top: `${(leaves[g].label[1] + 8) / tall * 100}%` }}>
          <b>{g}</b> {Math.round(had[g] / meals * 100)}%
        </li>
      ))}</ul>
    </div>
  )
}
