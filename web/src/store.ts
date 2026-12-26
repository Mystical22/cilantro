import { useSyncExternalStore } from 'react'
import { readBook, type Book } from './core/book'
import { today } from './core/days'
import { keepUp } from './core/groceries'
import { clearPhotos, loadPhoto, savePhoto } from './photos'
import { sampleBook } from './samples'

/** Holds the recipe book and saves it in this browser after every change. */
const key = 'cilantro-book'
let problem = ''
let book = load()
let snapshot = { book, problem }
const listeners = new Set<() => void>()

function load(): Book {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(key)
    return saved ? readBook(JSON.parse(saved)) : sampleBook()
  } catch {
    // Keep the unreadable copy instead of saving over it.
    if (saved) localStorage.setItem(`${key}-unreadable`, saved)
    problem = "Your saved recipes couldn't be read. A copy was kept."
    return sampleBook()
  }
}

/** True once, the first time someone opens Cilantro in this browser. */
export const isFirstVisit = (() => {
  try {
    const isNew = !localStorage.getItem(key) && !localStorage.getItem('cilantro-welcomed')
    localStorage.setItem('cilantro-welcomed', 'yes')
    return isNew
  } catch {
    return false
  }
})()

function announce() {
  snapshot = { book, problem }
  listeners.forEach((listener) => listener())
}

const editListeners = new Set<() => void>()
/** Tells when someone changes the book here, but not when an account does. */
export const onEdit = (listener: () => void) => { editListeners.add(listener) }

export function change(edit: (book: Book) => Book) {
  save(keepUp(book, edit(book)))
  editListeners.forEach((listener) => listener())
}

/** Puts a book in place exactly as it is. */
export function replaceBook(next: Book) {
  if (JSON.stringify(next) !== JSON.stringify(book)) save(next)
}

/** The newest book, even if another tab has only just changed it. */
export function currentBook(): Book {
  if (!isStored) return book
  try {
    const saved = localStorage.getItem(key)
    if (saved && saved !== JSON.stringify(book)) { book = readBook(JSON.parse(saved)); announce() }
  } catch { /* The one in memory will do. */ }
  return book
}

let isStored = true
function save(next: Book) {
  book = next
  try {
    localStorage.setItem(key, JSON.stringify(book))
    isStored = true
    problem = ''
  } catch {
    isStored = false
    problem = "That change couldn't be saved. This browser may be out of space or in private mode."
  }
  announce()
}

export function dismissProblem() {
  problem = ''
  announce()
}

// Another tab changed the book.
addEventListener('storage', (event) => {
  if (event.key !== key || !event.newValue) return
  book = readBook(JSON.parse(event.newValue))
  announce()
})

export function useStore() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => snapshot)
}

export async function backup(): Promise<File> {
  const photos: Record<string, string> = {}
  for (const { photo } of book.meals) {
    const data = photo && (await loadPhoto(photo))
    if (photo && data) photos[photo] = data
  }
  return new File([JSON.stringify({ ...book, photos }, null, 2)], `cilantro-${today()}.json`, { type: 'application/json' })
}

/** Replaces everything with what's in the file. Reads it fully before touching anything. */
export async function restore(file: File) {
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error("That file couldn't be read.")
  }
  const restored = readBook(data)
  const photos = Object.entries(data.photos ?? {}).filter(([, p]) => typeof p === 'string' && p.startsWith('data:image/'))
  await clearPhotos()
  for (const [id, photo] of photos) await savePhoto(photo as string, id)
  change(() => restored)
}
