import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import { 
  initializeAuth, 
  getAuth, 
  Auth 
} from "firebase/auth";
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
/*
const firebaseConfig = {
  apiKey: "AIzaSyA9uFftGImhINJ5pAm0NyUxzx0HGRSTV78",
  authDomain: "wwit-hrms-project.firebaseapp.com",
  projectId: "wwit-hrms-project",
  storageBucket: "wwit-hrms-project.firebasestorage.app",
  messagingSenderId: "652955134577",
  appId: "1:652955134577:web:d7043b04a451ab55b909d0"
};*/
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
}; 

// 1. Initialize App
let app: FirebaseApp;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// 2. Initialize Auth
let auth: Auth;

if (Platform.OS === 'web') {
  // ✅ Web: Standard initialization
  auth = getAuth(app);
} else {
  // 📱 Mobile: Use require() to bypass the TypeScript error
  // This tells TS to ignore that 'getReactNativePersistence' is missing from the types
  // @ts-ignore
  const { getReactNativePersistence } = require("firebase/auth");

  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
}

export { app, auth };