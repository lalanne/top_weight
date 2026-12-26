import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

// Web Firebase SDK setup (native uses @react-native-firebase, configured by
// GoogleService-Info.plist / google-services.json). Config comes from
// EXPO_PUBLIC_* env vars so nothing is hardcoded — same as cheap.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// getAuth() throws synchronously (auth/invalid-api-key) when the config is
// missing. Degrade to null instead, so a fresh clone or CI web export still
// loads; only signing in fails until a real Firebase project is configured.
export let app: FirebaseApp | null;
export let auth: Auth | null;
export let db: Firestore | null;
export let storage: FirebaseStorage | null;
try {
  if (!firebaseConfig.apiKey) throw new Error('Firebase web config is not set');
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Offline cache in IndexedDB (spec 000: works offline once loaded),
  // shared between tabs so two open tabs don't fight over it.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  storage = getStorage(app);
} catch {
  app = null;
  auth = null;
  db = null;
  storage = null;
}
