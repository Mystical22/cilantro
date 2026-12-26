import type { FirebaseOptions } from 'firebase/app'

/**
 * Which Firebase project holds the accounts. The config comes from the Firebase console.
 * It's meant to be public: firestore.rules is what keeps each book private.
 * Make it `null` and the site has no sign-in at all.
 */
const config: FirebaseOptions | null = {
  apiKey: 'AIzaSyBix5bcWBbi8K1wFTuEqoQEp_2LwNZKhZI',
  authDomain: 'cilantro-aa939.firebaseapp.com',
  projectId: 'cilantro-aa939',
  appId: '1:723197607178:web:945b84368bcacf2155cef3',
}

/** `VITE_EMULATOR=1` uses Firebase's test tools on this computer instead of the real project. */
export const isPractice = import.meta.env.VITE_EMULATOR === '1'
export const firebaseConfig = isPractice
  ? { apiKey: 'demo', projectId: 'demo-cilantro', authDomain: 'demo-cilantro.firebaseapp.com' }
  : config
