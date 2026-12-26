import type { FirebaseOptions } from 'firebase/app'

/**
 * Which Firebase project holds the accounts. Paste the config from the Firebase console over `null`.
 * It's meant to be public: firestore.rules is what keeps each book private.
 * While it's null, the site has no sign-in at all.
 */
const config: FirebaseOptions | null = null

/** `VITE_EMULATOR=1` uses Firebase's test tools on this computer instead of the real project. */
export const isPractice = import.meta.env.VITE_EMULATOR === '1'
export const firebaseConfig = isPractice
  ? { apiKey: 'demo', projectId: 'demo-cilantro', authDomain: 'demo-cilantro.firebaseapp.com' }
  : config
