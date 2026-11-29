import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { THEME } from '../theme';

export default function SignInScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) navigation.replace('ChatList');
    });
    return unsub;
  }, [navigation]);

  const saveUserProfile = async (user) => {
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          email: user.email,
          displayName: user.email?.split('@')[0] || 'User',
          lastSeen: serverTimestamp(),
          online: true,
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Could not save user profile:', err.message);
    }
  };

  const fmt = (e) => {
    const map = {
      'auth/invalid-credential': 'Wrong email or password.',
      'auth/user-not-found': 'No account with this email. Tap Create Account.',
      'auth/email-already-in-use': 'Email already registered. Tap Sign In.',
      'auth/weak-password': 'Password must be at least 6 characters.',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/network-request-failed': 'Network error — check your internet.',
    };
    return map[e.code] || e.message;
  };

  const submit = async (fn) => {
    if (!email.trim() || !password) {
      setError('Enter both email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const cred = await fn(auth, email.trim(), password);
      await saveUserProfile(cred.user);
      navigation.replace('ChatList');
    } catch (e) {
      setError(fmt(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={s.hero}>
        <Text style={s.logo}>💬</Text>
        <Text style={s.title}>Notify</Text>
        <Text style={s.subtitle}>Simple. Fast. Secure.</Text>
      </View>

      <View style={s.card}>
        <TextInput
          placeholder="Email"
          placeholderTextColor={THEME.textSecondary}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          style={s.input}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor={THEME.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={s.input}
        />

        {error ? <Text style={s.error}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator color={THEME.teal} size="large" style={{ marginVertical: 16 }} />
        ) : (
          <>
            <TouchableOpacity style={s.btn} onPress={() => submit(signInWithEmailAndPassword)}>
              <Text style={s.btnText}>SIGN IN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btn, s.btnOutline]}
              onPress={() => submit(createUserWithEmailAndPassword)}
            >
              <Text style={[s.btnText, { color: THEME.teal }]}>CREATE ACCOUNT</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg, justifyContent: 'center', padding: 24 },
  hero: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 56 },
  title: { fontSize: 32, fontWeight: '800', color: THEME.headerText, marginTop: 8 },
  subtitle: { fontSize: 14, color: THEME.textSecondary, marginTop: 4 },
  card: { backgroundColor: THEME.headerBg, borderRadius: 16, padding: 20 },
  input: {
    backgroundColor: THEME.inputBg,
    color: THEME.inputText,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  error: { color: THEME.danger, marginBottom: 10, fontSize: 13 },
  btn: {
    backgroundColor: THEME.teal,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: THEME.teal,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15, letterSpacing: 0.5 },
});
