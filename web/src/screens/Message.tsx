import { useState } from 'react'
import { Sheet, useTask } from '../ui'
import { words } from '../words'

/** Formspree emails it on, so the address it goes to is never in the page. */
async function send(form: FormData) {
  if (!navigator.onLine) throw new Error(words.messageOffline)
  const answer = await fetch(words.contactLink, { method: 'POST', body: form, headers: { Accept: 'application/json' } })
    .catch(() => { throw new Error(words.messageFailed) })
  if (!answer.ok) throw new Error(words.messageFailed)
}

/** A note to whoever runs Cilantro. What's typed stays put if it can't be sent. */
export function Message({ onClose }: { onClose: () => void }) {
  const task = useTask()
  const [text, setText] = useState('')
  const [isSent, setIsSent] = useState(false)

  if (isSent) return <Sheet title={words.messageSent} dismiss="Done" onClose={onClose}><p role="status">{words.messageThanks}</p></Sheet>
  return (
    <Sheet title={words.contactTitle} onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        if (!form.get('email')) form.delete('email')
        if (text.trim() && !task.isBusy) task.run(async () => { await send(form); setIsSent(true) })
      }}>
        <label>{words.messageLabel}<textarea name="message" rows={6} maxLength={4000} required value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label>{words.messageEmail}<input name="email" type="email" autoComplete="email" /></label>
        {/* Only a bot fills this in, and Formspree drops those. */}
        <input name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden hidden />
        <div className="sheet-end">
          {task.problem && <p role="alert" className="small">{task.problem}</p>}
          <button className="cut" disabled={task.isBusy || !text.trim()}>{task.isBusy ? 'Sending' : 'Send'}</button>
        </div>
      </form>
    </Sheet>
  )
}
