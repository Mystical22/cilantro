import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { groups, slices, type Group, type Summary } from './core/nutrition'
import { frond, frondPie, G, gouache, L } from './paint/brush.js'

/** Where each leaf grows, how it leans, its two greens, and the box you can tap: left, top, and where its label starts. */
const leaves: Record<Group, { x: number; y: number; turn: number; greens: [string, string]; box: [number, number, number] }> = {
  veggies: { x: 142, y: 192, turn: 54, greens: ['#3f7f38', '#22552a'], box: [123, 150, 230] },
  protein: { x: 58, y: 198, turn: -54, greens: ['#2f6b32', '#1c4a25'], box: [3, 156, 235] },
  grains: { x: 140, y: 88, turn: 50, greens: ['#2b6430', '#1a4423'], box: [124, 52, 124] },
  fruit: { x: 61, y: 92, turn: -50, greens: ['#4d8f3d', '#2a6030'], box: [2, 54, 127] },
  dairy: { x: 101, y: 66, turn: 0, greens: ['#5d9e45', '#2f6b32'], box: [64, -20, 68] },
}
const twigs = ['M97 262C102 214 97 150 101 68', 'M99 232C90 214 76 204 58 198', 'M99 222C108 206 124 196 142 192', 'M99 132C92 112 78 98 61 92', 'M99 124C106 106 122 94 140 88']
const full = 43, wide = 216, tall = 280, boxWide = 74
const across = (x: number) => `${(x + 8) / wide * 100}%`, down = (y: number) => `${(y + 8) / tall * 100}%`
const image = (painted: string, height: number) => `data:image/svg+xml,${encodeURIComponent(gouache(painted, 4, wide * 3, height))}`

/** A painted sprig with a leaf for each food group. A leaf fills its pale outline once every meal has had that food. */
export function FoodSprig({ meals, had, foods }: Pick<Summary, 'meals' | 'had' | 'foods'>) {
  const [open, setOpen] = useState<Group>()
  const last = useRef<Group>(undefined)
  const picture = useMemo(() => {
    const painted = twigs.map((d, i) => L(d, '#5f8f3c', i ? 4 : 5)).join('') + (Object.keys(leaves) as Group[]).map((g) => {
      const { x, y, turn, greens } = leaves[g]
      return G(frond(0, 0, full, turn, '#d3deb9', '#a9bb88') + (had[g] ? frond(0, 0, full * Math.sqrt(had[g] / meals), turn, ...greens) : ''), `translate(${x} ${y})`)
    }).join('')
    return image(painted, tall)
  }, [meals, had.veggies, had.fruit, had.grains, had.protein, had.dairy])

  if (open) return <LeafPie group={open} foods={foods[open]} sprig={picture} onBack={() => { last.current = open; setOpen(undefined) }} />
  return (
    <div className="sprig">
      <img src={picture} alt="" />
      {groups.map((g) => {
        const { box: [left, top, label] } = leaves[g], percent = Math.round(had[g] / meals * 100)
        return (
          <button key={g} disabled={!had[g]} onClick={() => setOpen(g)} className={g === 'dairy' ? 'crown' : undefined}
            ref={(b) => { if (b && last.current === g) { last.current = undefined; b.focus({ preventScroll: true }) } }}
            aria-label={`${g}, in ${percent}% of your meals${had[g] ? '. See which foods' : ''}`}
            style={{ left: across(left), top: down(top), width: `${boxWide / wide * 100}%`, height: g === 'dairy' ? `${(label - top) / tall * 100}%` : `calc(${(label - top) / tall * 100}% + 42px)` }}>
            <b>{g}</b>{percent}%
          </button>
        )
      })}
    </div>
  )
}

const colors = ['#5f9a3a', '#b23a25', '#e8a93a', '#3f63a8', '#b9ae95'] // the first four stay apart for color blind eyes
const pieTall = 172, pieX = 100, pieY = 126, pieSize = 112

/** One leaf up close, cut into the foods behind it. It grows out of the spot where it was on the sprig. */
function LeafPie({ group, foods, sprig, onBack }: { group: Group; foods: Summary['foods'][Group]; sprig: string; onBack: () => void }) {
  const cut = slices(foods), { x, y, turn } = leaves[group]
  const picture = useMemo(() => image(G(frondPie(pieSize, cut.map((s, i) => ({ part: s.part, color: colors[i] }))), `translate(${pieX} ${pieY})`), pieTall), [JSON.stringify(cut)])
  const from = {
    '--x': `${(x - pieX) / wide * 100}%`, '--y': `${(y - pieY) / pieTall * 100}%`, '--turn': `${turn}deg`, '--small': full / pieSize,
    '--joint': `${across(pieX)} ${(pieY + 8) / pieTall * 100}%`, '--leaf': `${across(x)} ${down(y)}`,
  } as CSSProperties
  return (
    <div className="leaf-pie" style={from}>
      <button className="quiet" ref={(b) => b?.focus({ preventScroll: true })} onClick={onBack}>← Whole sprig</button>
      <h3>{group}</h3>
      <div className="zoom">
        <img className="passing" src={sprig} alt="" />
        <img className="pie" src={picture} alt="" />
      </div>
      <ul>{cut.map((s, i) => <li key={s.name}><i style={{ background: colors[i] }} /><span>{s.name}{s.of && <small>{s.of.join(', ')}</small>}</span><b>{s.percent}%</b></li>)}</ul>
    </div>
  )
}
