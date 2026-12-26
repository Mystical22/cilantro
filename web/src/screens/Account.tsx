import { useEffect, useRef, useState } from 'react'
import { deleteAccount, hasAccounts, prepare, signIn, signOut, sync, useAccount } from '../account'
import { Back, Confirm, useTask } from '../ui'
import { words } from '../words'

export function Account() {
  const account = useAccount()
  const task = useTask()
  const [other, setOther] = useState<{ hasUnsaved: boolean }>()
  const [isDeleting, setIsDeleting] = useState(false)
  const answer = useRef<(yes: boolean) => void>(() => {})
  useEffect(() => { if (hasAccounts) prepare().catch(() => {}) }, [])
  const reply = (yes: boolean) => { setOther(undefined); answer.current(yes) }
  const belongsToOther = (hasUnsaved: boolean) => new Promise<boolean>((resolve) => { answer.current = resolve; setOther({ hasUnsaved }) })

  return (
    <>
      <Back to="/">{words.garden}</Back>
      <h1>{account.status === 'in' ? words.accountTitle : words.signInTitle}</h1>
      {account.status === 'in' ? (
        <>
          <p>Signed in as {account.email}.</p>
          <p role="status">{account.problem || words.sync[account.sync]}</p>
          <div className="actions">
            <button className="quiet" disabled={task.isBusy} onClick={() => sync()}>Sync now</button>
            <button className="quiet" disabled={task.isBusy} onClick={() => task.run(signOut)}>Sign out</button>
            <button className="quiet" disabled={task.isBusy} onClick={() => setIsDeleting(true)}>Delete account</button>
          </div>
        </>
      ) : hasAccounts ? (
        <>
          <p>{words.signInDetail}</p>
          <div className="rows">
            <button className="cut" disabled={task.isBusy || account.status === 'loading'} onClick={() => task.run(() => signIn(belongsToOther))}>Sign in with Google</button>
          </div>
        </>
      ) : <p>{words.noAccounts}</p>}
      {task.problem && <p role="alert">{task.problem}</p>}
      <p className="small">{words.photosStay} <a href="#/privacy">What Cilantro keeps</a></p>
      {other && (
        <Confirm title="Someone else's recipes" action="Swap" onClose={() => reply(false)} onYes={() => reply(true)}
          detail={`The recipes here belong to a different account. They'll leave this device and yours will take their place.${other.hasUnsaved ? " Some changes here aren't in that account and would be lost, so cancel and save a backup first if you need them." : ' They stay in that account.'}`} />
      )}
      {isDeleting && (
        <Confirm title="Delete your account?" action="Delete" onClose={() => setIsDeleting(false)}
          detail="Your account and the recipe book in it are deleted for good. The recipes on this device stay here. Google will ask you to confirm it's you."
          onYes={() => { setIsDeleting(false); task.run(deleteAccount) }} />
      )}
    </>
  )
}

export function Privacy() {
  return (
    <>
      <Back to="/">{words.garden}</Back>
      <h1>What Cilantro keeps</h1>
      <div className="prose">
        <h2>Without an account</h2>
        <p>Your recipes, plans, groceries, diary and photos are saved in this browser, on this device. They aren't sent anywhere.</p>
        <h2>With an account</h2>
        <p>Your recipes, plans, groceries and diary are also saved with Firebase, a Google service, so they can show up on your other devices. Meal photos stay on the device you added them on.</p>
        <p>Signing in shares your name, email address and profile picture from Google with Firebase. They're only used to sign you in. Cilantro never sees your Google password.</p>
        <p>Other people using Cilantro can't see your book. The person who runs Cilantro could look inside the database, so don't keep secrets in your recipes.</p>
        <h2>Deleting it</h2>
        <p>Your account page has a Delete account button. It deletes your account and the book in it right away. Recipes on your devices stay until you delete them there.</p>
        <h2>Other sites</h2>
        <p>When you paste a YouTube link, Cilantro asks YouTube for that video's details. There are no ads and no tracking.</p>
      </div>
    </>
  )
}
