import { useSyncExternalStore } from 'react'
import { emptyBook, readBook, type Book } from './core/book'
import { mergeBooks } from './core/merge'
import { firebaseConfig } from './firebase-config'
import { currentBook, onEdit, replaceBook } from './store'

/** Keeps the book on this device and the one in someone's account the same. The device always works by itself. */
export const hasAccounts = firebaseConfig !== null

interface Account {
  /** `loading` is only while Firebase starts. */
  status: 'loading' | 'out' | 'in'
  /** What they go by, from their Google account. */
  name: string
  email: string
  sync: 'saving' | 'saved' | 'waiting' | 'failed'
  problem: string
}

const signedInKey = 'cilantro-account', metKey = 'cilantro-synced'
let account: Account = { status: 'out', name: '', email: '', sync: 'saved', problem: '' }
let uid = ''
const listeners = new Set<() => void>()
function tell(next: Partial<Account>) {
  account = { ...account, ...next }
  listeners.forEach((listener) => listener())
}
export const useAccount = () => useSyncExternalStore((listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}, () => account)

/** What this device and the account both looked like last time, and whose account it was. */
function lastMet(): { uid: string; book: Book } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(metKey) ?? 'null')
    return saved && { uid: saved.uid, book: readBook(saved.book) }
  } catch {
    return null
  }
}
const remember = (book: Book) => localStorage.setItem(metKey, JSON.stringify({ uid, book }))
const same = (a: Book, b: Book) => JSON.stringify(a) === JSON.stringify(b)

let cloud: Promise<typeof import('./cloud')> | undefined
/** Loads Firebase. Called before the sign-in button is tapped, because Safari blocks windows that open late. */
export function prepare() {
  cloud ??= import('./cloud').then((c) => {
    c.watchUser((user) => {
      // Someone who's signing in is dealt with there, once it's clear whose recipes are here.
      if (isSigningIn) return
      if (!user) forget()
      // The page was closed before they said what to do with someone else's recipes.
      else if ((lastMet()?.uid ?? user.uid) !== user.uid) c.leave()
      else enter(user)
    })
    return c
  }).catch((error) => { cloud = undefined; throw error })
  return cloud
}

function enter(user: { uid: string; email: string | null; displayName: string | null }) {
  uid = user.uid
  localStorage.setItem(signedInKey, 'yes')
  tell({ status: 'in', name: user.displayName?.trim().split(/\s+/)[0] ?? '', email: user.email ?? '', problem: '' })
  sync()
}

function forget() {
  uid = ''
  localStorage.removeItem(signedInKey)
  tell({ status: 'out', name: '', email: '', sync: 'saved', problem: '' })
}

let isSigningIn = false
/** `belongsToOther` is asked when the recipes here were last saved to a different account. */
export async function signIn(belongsToOther: (hasUnsaved: boolean) => Promise<boolean>) {
  isSigningIn = true
  try {
    const c = await prepare()
    const user = await c.askGoogle()
    const met = lastMet()
    if (met && met.uid !== user.uid) {
      if (!await belongsToOther(!same(met.book, currentBook()))) return await c.leave()
      localStorage.removeItem(metKey)
      replaceBook(emptyBook())
    }
    enter(user)
  } catch (error) {
    const message = explain(error)
    if (message) throw new Error(message)
  } finally {
    isSigningIn = false
  }
}

export async function signOut() {
  // One last save. If it doesn't get through, the changes stay here and go in at the next sign-in.
  await Promise.race([sync(), new Promise((done) => setTimeout(done, 5000))])
  await (await prepare()).leave()
  forget()
}

export async function deleteAccount() {
  isDeleting = true
  try {
    await running
    await (await prepare()).deleteEverything()
    localStorage.removeItem(metKey)
    forget()
  } catch (error) {
    const message = explain(error)
    if (message) throw new Error(message)
  } finally {
    isDeleting = false
  }
}

function explain(error: unknown): string {
  const code = (error as { code?: string }).code ?? ''
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return ''
  if (/popup-blocked/.test(code)) return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'
  if (/user-mismatch/.test(code)) return "That's a different Google account. Pick the one you're signed in with."
  if (/network|unavailable/.test(code) || !navigator.onLine || /import|fetch/i.test(String(error))) return "Couldn't connect. Check your internet and try again."
  return "That didn't work. Try again in a moment."
}

let running: Promise<void> = Promise.resolve()
let isDeleting = false, isQueued = false, timer = 0

/** Brings this device and the account together. Never runs twice at once, not even in two tabs. */
export function sync(): Promise<void> {
  clearTimeout(timer)
  if (isQueued) return running
  isQueued = true
  running = running.then(async () => {
    isQueued = false
    const who = uid
    if (!who || isDeleting) return
    if (!navigator.onLine) return tell({ sync: 'waiting', problem: '' })
    if (!same(lastMet()?.book ?? emptyBook(), currentBook())) tell({ sync: 'saving' })
    try {
      const c = await prepare()
      const work = async () => {
        const met = lastMet(), base = met?.uid === who ? met.book : null
        const mine = currentBook()
        const merged = await c.meet(who, (theirs) => {
          // The account was deleted on another device. Don't bring it back.
          if (!theirs && base) return null
          return theirs ? mergeBooks(base, mine, theirs) : mine
        })
        if (uid !== who) return
        if (!merged) {
          localStorage.removeItem(metKey)
          await c.leave()
          return forget()
        }
        // Something may have changed here while that was on its way.
        const now = currentBook()
        replaceBook(same(now, mine) ? merged : mergeBooks(mine, now, merged))
        remember(merged)
        tell({ sync: 'saved', problem: '' })
        if (!same(currentBook(), merged)) later()
      }
      await (navigator.locks ? navigator.locks.request('cilantro-sync', work) : work())
    } catch (error) {
      if (uid !== who) return
      const code = (error as { code?: string }).code ?? ''
      if (!navigator.onLine || /unavailable|deadline|network/.test(code)) tell({ sync: 'waiting', problem: '' })
      else tell({ sync: 'failed', problem: (error as Error).message === 'too-big'
        ? "Your book is too big for the account. It's still safe on this device, so save a backup."
        : /quota|resource-exhausted/.test(code) ? "Cilantro has hit its free limit for today. Your recipes are safe here and will save tomorrow."
        : "Your recipes are safe on this device, but they couldn't be saved to your account. Cilantro will try again." })
    }
  })
  return running
}

function later() {
  if (!uid) return
  clearTimeout(timer)
  timer = setTimeout(sync, 1500) as unknown as number
}

if (hasAccounts) {
  onEdit(later)
  const isVisible = () => document.visibilityState === 'visible'
  addEventListener('online', () => { if (uid) sync() })
  // Picks up what changed on other devices while this one is just sitting open.
  setInterval(() => { if (uid && isVisible()) sync() }, 20_000)
  // Comes back with what changed elsewhere, and leaves with everything saved.
  document.addEventListener('visibilitychange', () => { if (uid && (isVisible() || !same(lastMet()?.book ?? emptyBook(), currentBook()))) sync() })
  if (localStorage.getItem(signedInKey)) {
    tell({ status: 'loading' })
    const start = () => prepare().catch(() => addEventListener('online', start, { once: true }))
    start()
  }
}
