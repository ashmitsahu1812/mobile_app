// firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAJKzbCuODCCF1c6T6a9pFzWUAg6sxTjf8",
  authDomain: "notify-bbcb0.firebaseapp.com",
  projectId: "notify-bbcb0",
  storageBucket: "notify-bbcb0.firebasestorage.app",
  messagingSenderId: "430241388207",
  appId: "1:430241388207:web:501c829dd3297b7039665a",
  measurementId: "G-RXKGZEK1W2",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
