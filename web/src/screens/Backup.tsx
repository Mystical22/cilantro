import { useState } from 'react'
import { sendFile } from '../card'
import { isSample } from '../samples'
import { backup, restore, useStore } from '../store'
import { Confirm, go, useTask } from '../ui'
import { words } from '../words'

export function Backup() {
  const { book } = useStore()
  const task = useTask()
  const [file, setFile] = useState<File>()
  const bring = (chosen: File) => task.run(async () => { await restore(chosen); go('/') })
  return (
    <section>
      <h2>{words.backupTitle}</h2>
      <div className="actions">
        <button className="quiet" disabled={task.isBusy} onClick={() => task.run(async () => sendFile(await backup()))}>Save a backup</button>
        <label className="quiet file">Restore a backup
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
