import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectDatabaseEmulator, getDatabase } from 'firebase/database'

const pakaiEmulator = import.meta.env.VITE_FIREBASE_EMULATOR === '1'

const firebaseConfig = pakaiEmulator
  ? {
      apiKey: 'emulator',
      authDomain: 'demo-gambaryuk.firebaseapp.com',
      databaseURL: 'http://127.0.0.1:9000?ns=demo-gambaryuk-default-rtdb',
      projectId: 'demo-gambaryuk',
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    }

export const configSiap = Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL)

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getDatabase(app)

if (pakaiEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectDatabaseEmulator(db, '127.0.0.1', 9000)
}
