import { useState } from 'react'
import { Sheet, useTask } from '../ui'
import { words } from '../words'

/** A Google script (email-me.gs) emails it on, so the address it goes to is never in the page. */
async function send(fields: Record<string, string>) {
  if (!navigator.onLine) throw new Error(words.messageOffline)
  const answer = await fetch(words.contactLink, { method: 'POST', body: new URLSearchParams(fields) }).then((r) => r.text()).catch(() => '')
  // Google answers with an ordinary page when something goes wrong.
  if (answer !== 'sent') throw new Error(words.messageFailed)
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
        const fields = { message: text, email: String(form.get('email')).trim(), website: String(form.get('website')) }
        if (text.trim() && !task.isBusy) task.run(async () => { await send(fields); setIsSent(true) })
      }}>
        <label>{words.messageLabel}<textarea name="message" rows={6} maxLength={4000} required value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label>{words.messageEmail}<input name="email" type="email" autoComplete="email" /></label>
        {/* Only a bot fills this in, and the script skips those. */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden hidden />
        <div className="sheet-end">
          {task.problem && <p role="alert" className="small">{task.problem}</p>}
          <button className="cut" disabled={task.isBusy || !text.trim()}>{task.isBusy ? 'Sending' : 'Send'}</button>
        </div>
      </form>
    </Sheet>
  )
}
