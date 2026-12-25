import { useEffect, useState } from 'react'
import { garland } from './paint/leaves.js'
import { Drawing } from './pictures'
import { dismissProblem, isFirstVisit, useStore } from './store'
import { AddRecipe } from './screens/Forms'
import { Backup } from './screens/Backup'
import { Garden } from './screens/Garden'
import { Harvest } from './screens/Harvest'
import { Groceries, Kitchen, Pantry } from './screens/Kitchen'
import { Plan } from './screens/Plan'
import { RecipePage } from './screens/RecipePage'
import { Welcome } from './screens/Welcome'
import { words } from './words'

/** Cilantro leaves around the main button. The size matches .leafy in the styles. */
const border = garland(156, 44, 12)

const readPath = () => location.hash.replace(/^#\/?/, '')

/** Something sent here from another app's share menu. */
function takeShared(): string {
  const params = new URLSearchParams(location.search)
  const shared = [...new Set(['title', 'text', 'url'].map((k) => params.get(k)).filter(Boolean))].join('\n')
  if (shared) history.replaceState(null, '', location.pathname + location.hash)
  return shared
}
let sharedAtStart = takeShared()

function Screen({ path }: { path: string }) {
  const [page, id] = path.split('/')
  if (page === 'recipe') return <RecipePage key={id} id={id} />
  if (page === 'kitchen') return id === 'pantry' ? <Pantry /> : id === 'plan' ? <Plan /> : id === 'groceries' ? <Groceries /> : <Kitchen />
  if (page === 'harvest') return <Harvest />
  if (page === 'backup') return <Backup />
  const shelf = page === 'seedlings' ? 'wantToTry' : 'mine'
  return <Garden key={shelf} shelf={shelf} />
}

export function App() {
  const { problem } = useStore()
  const [path, setPath] = useState(readPath)
  const [isAdding, setIsAdding] = useState(sharedAtStart !== '')
  const [isNew, setIsNew] = useState(isFirstVisit && !sharedAtStart)
  useEffect(() => {
    const move = () => { setPath(readPath()); scrollTo(0, 0) }
    addEventListener('hashchange', move)
    return () => removeEventListener('hashchange', move)
  }, [])

  if (isNew || path === 'welcome') {
    const enter = () => { setIsNew(false); if (path === 'welcome') location.hash = '/'; scrollTo(0, 0) }
    return <Welcome onStart={enter} onAdd={() => { enter(); setIsAdding(true) }} />
  }

  const tab = path.startsWith('kitchen') ? 'kitchen' : path.startsWith('harvest') ? 'harvest' : 'garden'
  return (
    <>
      <header className="top">
        <a className="brand" href="#/"><Drawing name="cilantro" />Cilantro</a>
        <div className="leafy">
          <button className="cut" onClick={() => setIsAdding(true)}>{words.add}</button>
          <span dangerouslySetInnerHTML={{ __html: border }} />
        </div>
      </header>
      <main>
        {problem && <p role="alert" className="problem">{words.problem} {problem} <button className="inline" onClick={dismissProblem}>OK</button></p>}
        <Screen path={path} />
      </main>
      <nav className="tabs" aria-label="Main">
        {([['garden', '#/', 'spinach'], ['kitchen', '#/kitchen', 'soysauce'], ['harvest', '#/harvest', 'tomato']] as const).map(([name, href, drawing]) => (
          <a key={name} href={href} aria-current={tab === name ? 'page' : undefined}><Drawing name={drawing} />{words[name]}</a>
        ))}
      </nav>
      {isAdding && <AddRecipe shared={sharedAtStart} onClose={() => { sharedAtStart = ''; setIsAdding(false) }} />}
    </>
  )
}
