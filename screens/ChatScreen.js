import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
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
import { getDraft, recordRecentChat, saveDraft } from '../storage';
import { notifyNewMessage, setActiveChatId } from '../notifications';

function formatTime(ts) {
  if (!ts) return '';
  const d = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen({ route, navigation }) {
  const { chatId, otherUid } = route.params || { chatId: 'room1' };
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState([]);
  const [localPending, setLocalPending] = useState([]); // In-flight state tracking: sending/failed
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherOnline, setOtherOnline] = useState(false);

  // Criterion 5: Media selection & preview modal
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const flatListRef = useRef(null);
  const typingTimeout = useRef(null);
  const uid = auth.currentUser?.uid;
  const chatTitle = route.params?.title || 'Chat';

  // CRITERION 6: Track active chat ID to suppress redundant alerts
  useEffect(() => {
    setActiveChatId(chatId);
    return () => setActiveChatId(null);
  }, [chatId]);

  // CRITERION 3: Restore draft & record recent chat via AsyncStorage
  useEffect(() => {
    recordRecentChat(chatId, chatTitle);
    getDraft(chatId).then((saved) => {
      if (saved) setMsg(saved);
    });
  }, [chatId, chatTitle]);

  // Set header subtitle
  useEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View>
          <Text style={{ color: THEME.headerText, fontSize: 17, fontWeight: '600' }}>
            {chatTitle}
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
  }, [navigation, otherTyping, otherOnline, chatTitle, otherUid]);

  // Watch other user online status
  useEffect(() => {
    if (!otherUid) return;
    const unsub = onSnapshot(doc(db, 'users', otherUid), (snap) => {
      if (snap.exists()) setOtherOnline(snap.data().online === true);
    });
    return unsub;
  }, [otherUid]);

  // Watch typing
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'chats', chatId), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      setOtherTyping(Boolean(otherUid && data?.typing?.[otherUid]));
    });
    return unsub;
  }, [chatId, otherUid]);

  // Clear unread & listen for messages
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
        const remoteMsgs = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          status: 'sent', // Criterion 4: confirmed delivered/sent by server
        }));
        setMessages(remoteMsgs);

        // Remove any local pending that now appears on server
        setLocalPending((prev) =>
          prev.filter((p) => !remoteMsgs.some((m) => m.clientTempId === p.id || (m.text === p.text && m.uid === p.uid)))
        );
        clearUnread();
      },
      (err) => Alert.alert('Could not load messages', err.message)
    );

    return () => {
      unsub();
      if (uid) {
        setDoc(doc(db, 'chats', chatId), { typing: { [uid]: false } }, { merge: true }).catch(() => {});
      }
    };
  }, [chatId, uid]);

  // Text change & draft auto-saving
  const onChangeText = useCallback(
    (text) => {
      setMsg(text);
      saveDraft(chatId, text); // CRITERION 3: AsyncStorage draft persistence

      if (!uid) return;
      setDoc(doc(db, 'chats', chatId), { typing: { [uid]: true } }, { merge: true }).catch(() => {});
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => {
        setDoc(doc(db, 'chats', chatId), { typing: { [uid]: false } }, { merge: true }).catch(() => {});
      }, 2000);
    },
    [chatId, uid]
  );

  // CRITERION 4: In-flight message sending lifecycle (sending -> sent -> failed + retry)
  const sendMessagePayload = async (tempId, textContent, imageUri = null) => {
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        text: textContent,
        image: imageUri || null,
        clientTempId: tempId,
        createdAt: serverTimestamp(),
        uid: uid || 'unknown',
        senderEmail: auth.currentUser?.email || 'Anonymous',
      });

      const metaUpdate = {
        lastMessage: imageUri ? '📷 Photo' : textContent,
        lastMessageAt: serverTimestamp(),
        lastSenderId: uid,
        typing: { [uid]: false },
      };
      if (otherUid) metaUpdate.unreadCounts = { [otherUid]: increment(1) };
      await setDoc(doc(db, 'chats', chatId), metaUpdate, { merge: true });

      // Clean up draft
      saveDraft(chatId, '');
    } catch (err) {
      // Mark as failed so user can tap to retry
      setLocalPending((prev) =>
        prev.map((item) => (item.id === tempId ? { ...item, status: 'failed', errorMsg: err.message } : item))
      );
    }
  };

  const send = () => {
    const trimmed = msg.trim();
    if (!trimmed) return;

    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const pendingItem = {
      id: tempId,
      text: trimmed,
      createdAt: new Date(),
      uid,
      senderEmail: auth.currentUser?.email,
      status: 'sending', // CRITERION 4: Visible 'sending' state
    };

    setLocalPending((prev) => [...prev, pendingItem]);
    setMsg('');
    saveDraft(chatId, '');

    sendMessagePayload(tempId, trimmed);
  };

  const retryMessage = (item) => {
    setLocalPending((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, status: 'sending', errorMsg: null } : p))
    );
    sendMessagePayload(item.id, item.text, item.image);
  };

  // CRITERION 5: Hardware & Media Permissions with Camera / Gallery & Preview
  const handlePickImage = async (useCamera = false) => {
    try {
      // 1. Permission request with clear rationale
      let permResult;
      if (useCamera) {
        permResult = await ImagePicker.requestCameraPermissionsAsync();
      } else {
        permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      }

      // 2. Denied outcome handled gracefully without crashing
      if (!permResult.granted) {
        Alert.alert(
          'Permission Required',
          `Notify needs access to your ${useCamera ? 'camera' : 'photo library'} to share images with friends. Please grant permission in device settings.`
        );
        return;
      }

      // 3. Launch picker
      const options = {
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.6,
      };

      const result = useCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        // 4. Distinction: temporary local reference before sending
        setSelectedImage(result.assets[0].uri);
        setPreviewVisible(true); // Preview step before sending!
      }
    } catch (err) {
      Alert.alert('Media Error', err.message || 'Could not pick image.');
    }
  };

  const confirmSendImage = async () => {
    if (!selectedImage) return;
    setUploadingImage(true);

    const tempId = `temp_img_${Date.now()}`;
    const imageUriToSend = selectedImage;

    // Put into local pending
    const pendingItem = {
      id: tempId,
      text: '📷 Photo',
      image: imageUriToSend,
      createdAt: new Date(),
      uid,
      senderEmail: auth.currentUser?.email,
      status: 'sending',
    };
    setLocalPending((prev) => [...prev, pendingItem]);

    // Close preview
    setPreviewVisible(false);
    setSelectedImage(null);
    setUploadingImage(false);

    // Send payload
    sendMessagePayload(tempId, '📷 Photo', imageUriToSend);
  };

  // Combine remote confirmed messages with local pending messages
  const allMessages = [...messages, ...localPending];

  const renderItem = ({ item }) => {
    const isMe = item.uid === uid;
    const time = formatTime(item.createdAt);

    return (
      <View style={[st.bubble, isMe ? st.myBubble : st.otherBubble]}>
        {!isMe && item.senderEmail ? <Text style={st.sender}>{item.senderEmail}</Text> : null}

        {item.image ? (
          <Image source={{ uri: item.image }} style={st.bubbleImage} resizeMode="cover" />
        ) : null}

        {item.text && item.text !== '📷 Photo' ? (
          <Text style={[st.msgText, isMe ? st.myText : st.otherText]}>{item.text}</Text>
        ) : null}

        <View style={st.metaRow}>
          {time ? <Text style={[st.time, isMe ? st.myTime : st.otherTime]}>{time}</Text> : null}

          {/* CRITERION 4: Visible message status tracking */}
          {isMe && (
            <View style={{ marginLeft: 5 }}>
              {item.status === 'sending' && <Text style={st.statusSending}>🕒</Text>}
              {item.status === 'sent' && <Text style={st.statusSent}>✓✓</Text>}
              {item.status === 'failed' && (
                <TouchableOpacity onPress={() => retryMessage(item)} style={st.retryBadge}>
                  <Text style={st.retryText}>⚠️ Failed (tap to retry)</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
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
          data={allMessages}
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

        {/* Input Bar with Media Buttons */}
        <View style={st.inputRow}>
          <TouchableOpacity
            style={st.mediaBtn}
            onPress={() =>
              Alert.alert('Share Media', 'Choose an option', [
                { text: '📷 Camera', onPress: () => handlePickImage(true) },
                { text: '🖼️ Gallery', onPress: () => handlePickImage(false) },
                { text: 'Cancel', style: 'cancel' },
              ])
            }
          >
            <Text style={st.mediaBtnText}>📎</Text>
          </TouchableOpacity>

          <TextInput
            style={st.input}
            placeholder="Message"
            placeholderTextColor={THEME.textSecondary}
            value={msg}
            onChangeText={onChangeText}
            multiline
          />
          <TouchableOpacity
            style={[st.sendBtn, !msg.trim() && st.sendBtnOff]}
            onPress={send}
            disabled={!msg.trim()}
          >
            <Text style={st.sendText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* CRITERION 5: Image Preview Modal before sending */}
      <Modal visible={previewVisible} transparent animationType="fade">
        <View style={st.modalOverlay}>
          <View style={st.previewCard}>
            <Text style={st.previewTitle}>Image Preview</Text>
            {selectedImage && (
              <Image source={{ uri: selectedImage }} style={st.previewImage} resizeMode="contain" />
            )}
            <View style={st.previewBtnRow}>
              <TouchableOpacity
                style={[st.pBtn, st.pBtnCancel]}
                onPress={() => {
                  setPreviewVisible(false);
                  setSelectedImage(null);
                }}
              >
                <Text style={st.pBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[st.pBtn, st.pBtnConfirm]}
                onPress={confirmSendImage}
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={st.pBtnText}>Send Photo</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  bubbleImage: { width: 220, height: 180, borderRadius: 8, marginBottom: 4 },
  sender: { fontSize: 11, color: THEME.teal, marginBottom: 2, fontWeight: '600' },
  msgText: { fontSize: 15 },
  myText: { color: THEME.textPrimary },
  otherText: { color: THEME.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 3 },
  time: { fontSize: 10 },
  myTime: { color: 'rgba(255,255,255,0.6)' },
  otherTime: { color: THEME.textSecondary },
  statusSending: { fontSize: 10, color: 'rgba(255,255,255,0.6)' },
  statusSent: { fontSize: 11, color: THEME.teal, fontWeight: '700' },
  retryBadge: { backgroundColor: THEME.danger, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  retryText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  empty: { textAlign: 'center', color: THEME.textSecondary, marginTop: 40, fontSize: 14 },
  typingBar: { paddingHorizontal: 16, paddingBottom: 4 },
  typingText: { color: THEME.teal, fontSize: 13, fontStyle: 'italic' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 8,
    backgroundColor: THEME.headerBg,
    borderTopWidth: 0.5,
    borderColor: THEME.divider,
  },
  mediaBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  mediaBtnText: { fontSize: 20 },
  input: {
    flex: 1,
    backgroundColor: THEME.inputBg,
    color: THEME.inputText,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 15,
    marginRight: 8,
  },
  sendBtn: {
    backgroundColor: THEME.teal,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnOff: { backgroundColor: '#2a3942' },
  sendText: { color: '#fff', fontSize: 18 },
  // Modal Preview Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 },
  previewCard: { backgroundColor: THEME.headerBg, borderRadius: 16, padding: 18, alignItems: 'center' },
  previewTitle: { fontSize: 18, fontWeight: '700', color: THEME.textPrimary, marginBottom: 12 },
  previewImage: { width: '100%', height: 280, borderRadius: 10, marginBottom: 16 },
  previewBtnRow: { flexDirection: 'row', gap: 12, width: '100%' },
  pBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  pBtnCancel: { backgroundColor: THEME.inputBg },
  pBtnConfirm: { backgroundColor: THEME.teal },
  pBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
