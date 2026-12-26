import { useEffect, useState } from 'react'
import { deleteAccount, hasAccounts, prepare, signOut, useAccount } from '../account'
import { isSample } from '../samples'
import { useStore } from '../store'
import { Back, Confirm, useTask } from '../ui'
import { words } from '../words'
import { Drawing } from '../pictures'
import { Backup } from './Backup'
import { Message } from './Message'
import { SignIn } from './SignIn'

function Account() {
  const account = useAccount()
  const task = useTask()
  useEffect(() => { if (hasAccounts) prepare().catch(() => {}) }, [])

  return (
    <section>
      <h2>{account.status === 'in' ? words.accountTitle : words.signInTitle}</h2>
      {account.status === 'in' ? (
        <>
          <div className="who">
            <p>{account.email}</p>
            <button className="quiet" disabled={task.isBusy} onClick={() => task.run(signOut)}>Sign out</button>
          </div>
          {/* It syncs by itself, so there's only something to say when it can't. */}
          <p role="status" className="small">{account.problem || (account.sync === 'waiting' && words.offline)}</p>
        </>
      ) : hasAccounts ? (
        <SignIn action="Sign in with Google" />
      ) : <p>{words.noAccounts}</p>}
      {task.problem && <p role="alert">{task.problem}</p>}
    </section>
  )
}

/** Last on the page, away from everything that gets tapped often. */
function DeleteAccount() {
  const { status } = useAccount()
  const task = useTask()
  const [isDeleting, setIsDeleting] = useState(false)
  if (status !== 'in') return null
  return (
    <div>
      <button className="quiet" disabled={task.isBusy} onClick={() => setIsDeleting(true)}>Delete account</button>
      {task.problem && <p role="alert">{task.problem}</p>}
      {isDeleting && (
        <Confirm title="Delete your account?" action="Delete" onClose={() => setIsDeleting(false)}
          detail="Your account and the recipe book in it are deleted for good. The recipes on this device stay here. Google will ask you to confirm it's you."
          onYes={() => { setIsDeleting(false); task.run(deleteAccount) }} />
      )}
    </div>
  )
}

/** Who's cooking: a few numbers, the account and backups. */
export function Profile() {
  const { book } = useStore()
  const { name } = useAccount()
  const [isWriting, setIsWriting] = useState(false)
  const own = book.recipes.filter((r) => !isSample(r))
  return (
    <>
      <div className="mine">
        <header className="me"><Drawing name="portrait" /><h1>{words.bunch(name)}</h1></header>
        <dl className="counts">
          {([['Recipes', own.filter((r) => r.shelf === 'mine').length], ['Want to try', own.filter((r) => r.shelf === 'wantToTry').length], ['Meals logged', book.meals.filter((m) => !m.recipeId?.startsWith('sample-')).length]] as const).map(([name, count]) => (
            <div key={name}><dt>{name}</dt><dd>{count}</dd></div>
          ))}
        </dl>
      </div>
      <div className="plots">
        <Account />
        <Backup />
        {words.contactLink && (
          <section>
            <h2>{words.contactTitle}</h2>
            <p>{words.contactDetail}</p>
            <div><button className="quiet" onClick={() => setIsWriting(true)}>{words.contactAction}</button></div>
          </section>
        )}
      </div>
      <div className="last">
        <footer><p className="credit">{words.credit}</p></footer>
        <DeleteAccount />
      </div>
      {isWriting && <Message onClose={() => setIsWriting(false)} />}
    </>
  )
}

export function Privacy() {
  return (
    <>
      <Back to="/welcome">{words.help}</Back>
      <h1>What Cilantro keeps</h1>
      <div className="prose">
        <h2>Without an account</h2>
        <p>Your recipes, plans, groceries, diary and photos are saved in this browser, on this device. They aren't sent anywhere.</p>
        <h2>With an account</h2>
        <p>Your recipes, plans, groceries and diary are also saved with Firebase, a Google service, so they can show up on your other devices. Meal photos stay on the device you added them on.</p>
        <p>Signing in shares your name, email address and profile picture from Google with Firebase. They're only used to sign you in and to put your first name on your profile. Cilantro never sees your Google password.</p>
        <p>Other people using Cilantro can't see your book. The person who runs Cilantro could look inside the database, so don't keep secrets in your recipes.</p>
        <h2>Deleting it</h2>
        <p>Your profile has a Delete account button. It deletes your account and the book in it right away. Recipes on your devices stay until you delete them there.</p>
        <h2>Other sites</h2>
        <p>When you paste a YouTube link, Cilantro asks YouTube for that video's details. There are no ads and no tracking.</p>
        {words.contactLink && <p>A message sent from your profile goes through Formspree, a form service, to the person who runs Cilantro. It has what you typed, and your email address only if you add it.</p>}
      </div>
    </>
  )
}
