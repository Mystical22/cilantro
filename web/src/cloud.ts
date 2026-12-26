import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser, GoogleAuthProvider, indexedDBLocalPersistence,
  initializeAuth, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite'
import { readBook, type Book } from './core/book'
import { firebaseConfig, isPractice } from './firebase-config'

/** Everything that talks to Firebase. Only loaded for people who use an account. */
const app = initializeApp(firebaseConfig!)
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver })
const db = getFirestore(app)
if (isPractice) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export type { User }
const google = new GoogleAuthProvider()
google.setCustomParameters({ prompt: 'select_account' })

export const watchUser = (tell: (user: User | null) => void) => onAuthStateChanged(auth, tell)
export const askGoogle = async () => (await signInWithPopup(auth, google)).user
export const leave = () => signOut(auth)

const place = (uid: string) => doc(db, 'books', uid)

/** Reads the account's book, lets `merge` decide what it should be, and saves that if it's different. */
export function meet(uid: string, merge: (theirs: Book | null) => Book | null): Promise<Book | null> {
  return runTransaction(db, async (transaction) => {
    const saved = await transaction.get(place(uid))
    const theirs = saved.exists() ? readBook(JSON.parse(saved.data().book)) : null
    const merged = merge(theirs)
    if (!merged) return null
    const text = JSON.stringify(merged)
    if (text !== JSON.stringify(theirs)) {
      // Firestore's limit for one document is 1 MB.
      if (new Blob([text]).size > 1_000_000) throw new Error('too-big')
      transaction.set(place(uid), { book: text, at: serverTimestamp() })
    }
    return merged
  })
}

/** Google asks who it is once more, then the book and the account are gone for good. */
export async function deleteEverything() {
  const { user } = await reauthenticateWithPopup(auth.currentUser!, google)
  await deleteDoc(place(user.uid))
  await deleteUser(user)
}
