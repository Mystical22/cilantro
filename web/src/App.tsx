import { useEffect, useState } from 'react'
import { dismissProblem, useStore } from './store'
import { AddRecipe } from './screens/Forms'
import { Backup } from './screens/Backup'
import { Garden } from './screens/Garden'
import { Harvest } from './screens/Harvest'
import { Groceries, Kitchen, Pantry, Plan } from './screens/Kitchen'
import { RecipePage } from './screens/RecipePage'
import { words } from './words'

const readPath = () => location.hash.replace(/^#\/?/, '')

/** Something sent here from another app's share menu. */
function takeShared(): string {
  const params = new URLSearchParams(location.search)
  const shared = [...new Set(['title', 'text', 'url'].map((k) => params.get(k)).filter(Boolean))].join('\n')
  if (shared) history.replaceState(null, '', location.pathname + location.hash)
  return shared
}
const sharedAtStart = takeShared()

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
  const [shared, setShared] = useState(sharedAtStart)
  useEffect(() => {
    const move = () => { setPath(readPath()); scrollTo(0, 0) }
    addEventListener('hashchange', move)
    return () => removeEventListener('hashchange', move)
  }, [])

  const tab = path.startsWith('kitchen') ? 'kitchen' : path.startsWith('harvest') ? 'harvest' : 'garden'
  return (
    <>
      <main>
        {problem && <p role="alert" className="problem paper">{words.problem} {problem} <button className="inline" onClick={dismissProblem}>OK</button></p>}
        <Screen path={path} />
      </main>
      <nav className="tabs" aria-label="Main">
        {([['garden', '#/'], ['kitchen', '#/kitchen'], ['harvest', '#/harvest']] as const).map(([name, href]) => (
          <a key={name} href={href} aria-current={tab === name ? 'page' : undefined}>{words[name]}</a>
        ))}
      </nav>
      {shared && <AddRecipe shared={shared} onClose={() => setShared('')} />}
    </>
  )
}
