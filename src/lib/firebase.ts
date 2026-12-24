import AsyncStorage from '@react-native-async-storage/async-storage';
import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { type Auth, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { type Firestore, getFirestore } from 'firebase/firestore';
import { type Functions, getFunctions } from 'firebase/functions';
import { type FirebaseStorage, getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import { getLanguage } from '@/i18n';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const existing = getApps().length > 0;
const app: FirebaseApp = existing ? getApp() : initializeApp(firebaseConfig);

// Persistência de sessão no nativo (AsyncStorage); getAuth normal na web.
const auth: Auth =
  Platform.OS === 'web' || existing
    ? getAuth(app)
    : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });

// Idioma dos emails do Firebase (confirmar conta, repor palavra-passe).
auth.languageCode = getLanguage() === 'pt' ? 'pt-PT' : 'en';

const db: Firestore = getFirestore(app);
const storage: FirebaseStorage = getStorage(app);
// Cloud Functions na mesma região em que estão publicadas (pasta `functions/`).
const functions: Functions = getFunctions(app, 'europe-west1');

export { app, auth, db, functions, storage };
