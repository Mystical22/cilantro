import { useEffect, useState } from 'react'
import { newId } from './core/recipe'

/** Meal photos, kept in the browser's database because they're too big for the recipe book. */
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cilantro', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('photos', mode)
      const request = action(transaction.objectStore('photos'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export const loadPhoto = (id: string) => run<string | undefined>('readonly', (s) => s.get(id))
export const deletePhoto = (id: string) => run('readwrite', (s) => s.delete(id))
export const clearPhotos = () => run('readwrite', (s) => s.clear())

export async function savePhoto(dataUrl: string, id: string = newId()): Promise<string> {
  await run('readwrite', (s) => s.put(dataUrl, id))
  return id
}

/** Undefined while it's loading, and empty if the photo is on another device. */
export function usePhoto(id: string | null): string | undefined {
  const [photo, setPhoto] = useState<string>()
  useEffect(() => {
    let isCurrent = true
    setPhoto(undefined)
    if (id) loadPhoto(id).then((p) => isCurrent && setPhoto(p ?? ''), () => isCurrent && setPhoto(''))
    return () => { isCurrent = false }
  }, [id])
  return photo
}
