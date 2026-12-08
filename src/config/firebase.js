// src/config/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Estos valores son públicos por diseño: la seguridad la dan las reglas.
export const firebaseConfig = {
  apiKey: "AIzaSyC9kAQHBBxw3z48Bmab9_LheuJVuIiDd6k",
  authDomain: "surf-skate-shop.firebaseapp.com",
  projectId: "surf-skate-shop",
  storageBucket: "surf-skate-shop.firebasestorage.app",
  messagingSenderId: "872979753124",
  appId: "1:872979753124:web:3389b5070623143055de31"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
export const storage = getStorage(app);