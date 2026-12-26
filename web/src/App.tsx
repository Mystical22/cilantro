import { useEffect, useState } from 'react'
import { Drawing } from './pictures'
import { dismissProblem, isFirstVisit, useStore } from './store'
import { Account, Privacy } from './screens/Account'
import { AddRecipe } from './screens/Forms'
import { Backup } from './screens/Backup'
import { Garden } from './screens/Garden'
import { Harvest } from './screens/Harvest'
import { Groceries, Kitchen, Pantry } from './screens/Kitchen'
import { Plan } from './screens/Plan'
import { RecipePage } from './screens/RecipePage'
import { Welcome } from './screens/Welcome'
import { words } from './words'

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
  if (page === 'account') return <Account />
  if (page === 'privacy') return <Privacy />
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
    return <Welcome onClose={enter} />
  }

  const tab = path.startsWith('kitchen') ? 'kitchen' : path.startsWith('harvest') ? 'harvest' : 'garden'
  return (
    <>
      <header className="top">
        <a className="brand" href="#/"><Drawing name="cilantro" />Cilantro</a>
        {tab === 'garden' && (
          <div className="top-buttons">
            <a className="help" href="#/welcome" title={words.help} aria-label={words.help}>?</a>
            <button className="cut plus" title={words.add} aria-label={words.add} onClick={() => setIsAdding(true)}><svg viewBox="0 0 28 28" aria-hidden><path d="M14 5v18M5 14h18" /></svg></button>
          </div>
        )}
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
