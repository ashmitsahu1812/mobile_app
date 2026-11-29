import { useEffect, useRef, useState } from 'react';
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

function formatTime(ts) {
  if (!ts) return '';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen({ route }) {
  const { chatId, otherUid } = route.params || { chatId: 'room1' };
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);
  const currentUid = auth.currentUser?.uid;

  useEffect(() => {
    const clearUnread = () => {
      if (!currentUid) return;
      setDoc(
        doc(db, 'chats', chatId),
        { unreadCounts: { [currentUid]: 0 } },
        { merge: true }
      ).catch(() => {});
    };

    clearUnread();

    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMessages(msgs);
        clearUnread();
      },
      (err) => {
        Alert.alert('Could not load messages', err.message);
      }
    );
    return unsub;
  }, [chatId, currentUid]);

  const send = async () => {
    const trimmed = msg.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: trimmed,
        createdAt: serverTimestamp(),
        uid: currentUid || 'unknown',
        senderEmail: auth.currentUser?.email || 'Anonymous',
      });

      const metaUpdate = {
        lastMessage: trimmed,
        lastMessageAt: serverTimestamp(),
        lastSenderId: currentUid || 'unknown',
      };
      if (otherUid) {
        metaUpdate.unreadCounts = {
          [otherUid]: increment(1),
        };
      }
      await setDoc(doc(db, 'chats', chatId), metaUpdate, { merge: true });

      setMsg('');
    } catch (err) {
      Alert.alert('Failed to send message', err.message);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }) => {
    const isMe = item.uid === currentUid;
    const timeStr = formatTime(item.createdAt);
    return (
      <View style={[styles.bubble, isMe ? styles.myBubble : styles.otherBubble]}>
        {!isMe && item.senderEmail ? (
          <Text style={styles.senderLabel}>{item.senderEmail}</Text>
        ) : null}
        <Text style={[styles.msgText, isMe ? styles.myMsgText : styles.otherMsgText]}>
          {item.text}
        </Text>
        {timeStr ? (
          <Text style={[styles.timeText, isMe ? styles.myTimeText : styles.otherTimeText]}>
            {timeStr}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No messages yet. Say hi!</Text>
          }
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={msg}
            onChangeText={setMsg}
            multiline
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!msg.trim() || sending) && styles.sendBtnDisabled]}
            onPress={send}
            disabled={!msg.trim() || sending}
          >
            <Text style={styles.sendBtnText}>{sending ? '...' : 'Send'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  container: {
    flex: 1,
  },
  listContent: {
    padding: 12,
    flexGrow: 1,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  otherBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  senderLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 2,
    fontWeight: '600',
  },
  msgText: {
    fontSize: 15,
  },
  myMsgText: {
    color: '#fff',
  },
  otherMsgText: {
    color: '#111',
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  myTimeText: {
    color: 'rgba(255,255,255,0.75)',
  },
  otherTimeText: {
    color: '#94a3b8',
  },
  emptyText: {
    textAlign: 'center',
    color: '#94a3b8',
    marginTop: 40,
    fontSize: 14,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d0d7de',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 15,
    marginRight: 8,
    backgroundColor: '#fafafa',
  },
  sendBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendBtnDisabled: {
    backgroundColor: '#94c6ff',
  },
  sendBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});
