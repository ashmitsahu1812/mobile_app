import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  addDoc,
  collection,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { THEME } from '../theme';

function formatTime(ts) {
  if (!ts) return '';
  const d = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen({ route, navigation }) {
  const { chatId, otherUid } = route.params || { chatId: 'room1' };
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherOnline, setOtherOnline] = useState(false);
  const flatListRef = useRef(null);
  const typingTimeout = useRef(null);
  const uid = auth.currentUser?.uid;

  // Set header subtitle for online / typing
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View>
          <Text style={{ color: THEME.headerText, fontSize: 17, fontWeight: '600' }}>
            {route.params?.title || 'Chat'}
          </Text>
          {otherTyping ? (
            <Text style={{ color: THEME.teal, fontSize: 12 }}>typing...</Text>
          ) : otherUid && otherOnline ? (
            <Text style={{ color: THEME.online, fontSize: 12 }}>online</Text>
          ) : otherUid ? (
            <Text style={{ color: THEME.textSecondary, fontSize: 12 }}>offline</Text>
          ) : null}
        </View>
      ),
    });
  }, [navigation, otherTyping, otherOnline, route.params?.title, otherUid]);

  // Watch other user's online status (DM only)
  useEffect(() => {
    if (!otherUid) return;
    const unsub = onSnapshot(doc(db, 'users', otherUid), (snap) => {
      if (snap.exists()) setOtherOnline(snap.data().online === true);
    });
    return unsub;
  }, [otherUid]);

  // Watch typing indicator
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'chats', chatId), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (otherUid && data?.typing?.[otherUid]) {
        setOtherTyping(true);
      } else {
        setOtherTyping(false);
      }
    });
    return unsub;
  }, [chatId, otherUid]);

  // Clear unread + load messages
  useEffect(() => {
    const clearUnread = () => {
      if (!uid) return;
      setDoc(doc(db, 'chats', chatId), { unreadCounts: { [uid]: 0 } }, { merge: true }).catch(() => {});
    };
    clearUnread();

    const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        clearUnread();
      },
      (err) => Alert.alert('Could not load messages', err.message)
    );

    // Clear own typing on unmount
    return () => {
      unsub();
      if (uid) {
        setDoc(doc(db, 'chats', chatId), { typing: { [uid]: false } }, { merge: true }).catch(() => {});
      }
    };
  }, [chatId, uid]);

  // Typing indicator writer
  const onChangeText = useCallback(
    (text) => {
      setMsg(text);
      if (!uid) return;
      setDoc(doc(db, 'chats', chatId), { typing: { [uid]: true } }, { merge: true }).catch(() => {});
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => {
        setDoc(doc(db, 'chats', chatId), { typing: { [uid]: false } }, { merge: true }).catch(() => {});
      }, 2000);
    },
    [chatId, uid]
  );

  const send = async () => {
    const trimmed = msg.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: trimmed,
        createdAt: serverTimestamp(),
        uid: uid || 'unknown',
        senderEmail: auth.currentUser?.email || 'Anonymous',
      });
      const metaUpdate = {
        lastMessage: trimmed,
        lastMessageAt: serverTimestamp(),
        lastSenderId: uid,
        typing: { [uid]: false },
      };
      if (otherUid) metaUpdate.unreadCounts = { [otherUid]: increment(1) };
      await setDoc(doc(db, 'chats', chatId), metaUpdate, { merge: true });
      setMsg('');
    } catch (err) {
      Alert.alert('Send failed', err.message);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }) => {
    const isMe = item.uid === uid;
    const time = formatTime(item.createdAt);
    return (
      <View style={[st.bubble, isMe ? st.myBubble : st.otherBubble]}>
        {!isMe && item.senderEmail ? <Text style={st.sender}>{item.senderEmail}</Text> : null}
        <Text style={[st.msgText, isMe ? st.myText : st.otherText]}>{item.text}</Text>
        {time ? <Text style={[st.time, isMe ? st.myTime : st.otherTime]}>{time}</Text> : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={st.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={st.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={st.list}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={st.empty}>No messages yet. Say hi! 👋</Text>}
        />

        {otherTyping && (
          <View style={st.typingBar}>
            <Text style={st.typingText}>typing...</Text>
          </View>
        )}

        <View style={st.inputRow}>
          <TextInput
            style={st.input}
            placeholder="Message"
            placeholderTextColor={THEME.textSecondary}
            value={msg}
            onChangeText={onChangeText}
            multiline
          />
          <TouchableOpacity
            style={[st.sendBtn, (!msg.trim() || sending) && st.sendBtnOff]}
            onPress={send}
            disabled={!msg.trim() || sending}
          >
            <Text style={st.sendText}>{sending ? '...' : '➤'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  flex: { flex: 1 },
  list: { padding: 12, flexGrow: 1 },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginBottom: 6 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: THEME.bubbleSent, borderBottomRightRadius: 2 },
  otherBubble: { alignSelf: 'flex-start', backgroundColor: THEME.bubbleReceived, borderBottomLeftRadius: 2 },
  sender: { fontSize: 11, color: THEME.teal, marginBottom: 2, fontWeight: '600' },
  msgText: { fontSize: 15 },
  myText: { color: THEME.textPrimary },
  otherText: { color: THEME.textPrimary },
  time: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  myTime: { color: 'rgba(255,255,255,0.55)' },
  otherTime: { color: THEME.textSecondary },
  empty: { textAlign: 'center', color: THEME.textSecondary, marginTop: 40, fontSize: 14 },
  typingBar: { paddingHorizontal: 16, paddingBottom: 4 },
  typingText: { color: THEME.teal, fontSize: 13, fontStyle: 'italic' },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', padding: 8,
    backgroundColor: THEME.headerBg, borderTopWidth: 0.5, borderColor: THEME.divider,
  },
  input: {
    flex: 1, backgroundColor: THEME.inputBg, color: THEME.inputText,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10,
    maxHeight: 100, fontSize: 15, marginRight: 8,
  },
  sendBtn: { backgroundColor: THEME.teal, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  sendBtnOff: { backgroundColor: '#2a3942' },
  sendText: { color: '#fff', fontSize: 18 },
});
