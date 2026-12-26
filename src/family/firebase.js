import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const emulator = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true'
  && ['localhost','127.0.0.1'].includes(location.hostname);

const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = emulator || Boolean(
  envConfig.apiKey && envConfig.authDomain && envConfig.projectId && envConfig.appId,
);

const app = initializeApp(firebaseConfigured && !emulator
  ? envConfig
  : { projectId:'demo-lumvee-epochs', apiKey:'demo-key', authDomain:'localhost' });

export const auth = getAuth(app);
export const database = getFirestore(app);

if (emulator) {
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{ disableWarnings:true });
  connectFirestoreEmulator(database,'127.0.0.1',8086);
}
