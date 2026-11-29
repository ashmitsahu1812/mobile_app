import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { THEME } from '../theme';

export default function ProfileScreen() {
  const uid = auth.currentUser?.uid;
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    const unsub = onSnapshot(doc(db, 'users', uid), (snap) => {
      if (snap.exists()) {
        setName(snap.data().displayName || '');
      }
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  const save = async () => {
    if (!uid || !name.trim()) return;
    await updateDoc(doc(db, 'users', uid), {
      displayName: name.trim(),
      lastSeen: serverTimestamp(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={THEME.teal} />;

  return (
    <View style={s.container}>
      <View style={s.avatarCircle}>
        <Text style={s.avatarText}>{(name || '?')[0].toUpperCase()}</Text>
      </View>

      <Text style={s.label}>Display Name</Text>
      <TextInput
        style={s.input}
        value={name}
        onChangeText={setName}
        placeholder="Enter your name"
        placeholderTextColor={THEME.textSecondary}
        maxLength={30}
      />

      <Text style={s.label}>Email</Text>
      <Text style={s.email}>{auth.currentUser?.email}</Text>

      <TouchableOpacity style={s.btn} onPress={save}>
        <Text style={s.btnText}>{saved ? '✓ Saved!' : 'Save'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg, padding: 24, alignItems: 'center' },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: THEME.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    marginTop: 20,
  },
  avatarText: { fontSize: 36, fontWeight: '700', color: '#fff' },
  label: { alignSelf: 'flex-start', fontSize: 12, color: THEME.textSecondary, marginBottom: 6, fontWeight: '600', textTransform: 'uppercase' },
  input: {
    backgroundColor: THEME.inputBg,
    color: THEME.inputText,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    width: '100%',
  },
  email: { color: THEME.textSecondary, fontSize: 15, marginBottom: 24, alignSelf: 'flex-start' },
  btn: {
    backgroundColor: THEME.teal,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
