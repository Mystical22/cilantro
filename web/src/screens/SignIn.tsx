import { useEffect, useRef, useState } from 'react'
import { prepare, signIn, useAccount } from '../account'
import { Confirm, useTask } from '../ui'

/** The Google button and everything that can come up on the way in. A first sign-in makes the account. */
export function SignIn({ action }: { action: string }) {
  const { status } = useAccount()
  const task = useTask()
  const [other, setOther] = useState<{ hasUnsaved: boolean }>()
  const answer = useRef<(yes: boolean) => void>(() => {})
  useEffect(() => { prepare().catch(() => {}) }, [])
  const reply = (yes: boolean) => { setOther(undefined); answer.current(yes) }
  const belongsToOther = (hasUnsaved: boolean) => new Promise<boolean>((resolve) => { answer.current = resolve; setOther({ hasUnsaved }) })
  return (
    <>
      <div className="choices">
        <button className="cut" disabled={task.isBusy || status === 'loading'} onClick={() => task.run(() => signIn(belongsToOther))}>{action}</button>
      </div>
      {task.problem && <p role="alert">{task.problem}</p>}
      {other && (
        <Confirm title="Someone else's recipes" action="Swap" onClose={() => reply(false)} onYes={() => reply(true)}
          detail={`The recipes here belong to a different account. They'll leave this device and yours will take their place.${other.hasUnsaved ? " Some changes here aren't in that account and would be lost, so cancel and save a backup first if you need them." : ' They stay in that account.'}`} />
      )}
    </>
  )
}
