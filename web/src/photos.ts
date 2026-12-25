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

/** Shrinks a photo so hundreds of them fit. */
export async function shrink(file: File, longest = 1200): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } catch {
    throw new Error("That photo couldn't be opened.")
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function usePhoto(id: string | null): string | undefined {
  const [photo, setPhoto] = useState<string>()
  useEffect(() => {
    let isCurrent = true
    setPhoto(undefined)
    if (id) loadPhoto(id).then((p) => isCurrent && setPhoto(p), () => {})
    return () => { isCurrent = false }
  }, [id])
  return photo
}
