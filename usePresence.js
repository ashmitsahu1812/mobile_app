import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';

export function usePresence() {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const setOnline = (online) => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      setDoc(
        doc(db, 'users', uid),
        { online, lastSeen: serverTimestamp() },
        { merge: true }
      ).catch(() => {});
    };

    setOnline(true);

    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        setOnline(true);
      } else if (next.match(/inactive|background/)) {
        setOnline(false);
      }
      appState.current = next;
    });

    return () => {
      setOnline(false);
      sub.remove();
    };
  }, []);
}
