import { useState } from 'react'
import { useAccount } from '../account'
import { sendFile } from '../card'
import { isSample } from '../samples'
import { backup, restore, useStore } from '../store'
import { Confirm, go, useTask } from '../ui'
import { words } from '../words'

export function Backup() {
  const { book } = useStore()
  const isSignedIn = useAccount().status === 'in'
  const task = useTask()
  const [file, setFile] = useState<File>()
  const bring = (chosen: File) => task.run(async () => { await restore(chosen); go('/') })
  return (
    <section>
      <h2>{words.backupTitle}</h2>
      <p>{!isSignedIn && 'Your recipes and photos live in this browser, on this device. '}Save a backup now and then, or use one to move everything, photos too, to another device.</p>
      <div className="choices">
        <button className="cut" disabled={task.isBusy} onClick={() => task.run(async () => sendFile(await backup()))}>Save a backup</button>
        <label className="file cut">Restore a backup
          <input type="file" accept=".json,application/json" onChange={(e) => {
            const chosen = e.target.files?.[0]
            e.target.value = ''
            if (!chosen) return
            if (book.recipes.every(isSample) && !book.meals.length) bring(chosen)
            else setFile(chosen)
          }} />
        </label>
      </div>
      {task.problem && <p role="alert">{task.problem}</p>}
      {file && (
        <Confirm title="Replace everything?" detail="The recipes, meals and photos here now will be replaced by the backup." action="Replace"
          onClose={() => setFile(undefined)} onYes={() => { setFile(undefined); bring(file) }} />
      )}
    </section>
  )
}
