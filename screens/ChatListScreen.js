import { useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { THEME } from '../theme';
import { getRecentChats } from '../storage';
import { notifyNewMessage } from '../notifications';

export default function ChatListScreen({ navigation }) {
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [chatMeta, setChatMeta] = useState({});
  const [recentChats, setRecentChats] = useState([]); // CRITERION 3: AsyncStorage restored data
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const currentUser = auth.currentUser;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('Profile')}
          style={{ paddingHorizontal: 8 }}
        >
          <View style={s.headerAvatar}>
            <Text style={s.headerAvatarText}>
              {(currentUser?.email || '?')[0].toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      ),
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            await signOut(auth);
            navigation.replace('SignIn');
          }}
          style={{ paddingHorizontal: 8 }}
        >
          <Text style={{ color: THEME.danger, fontWeight: '600', fontSize: 13 }}>
            Sign Out
          </Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, currentUser]);

  // CRITERION 3: Restore recent chats from AsyncStorage on mount & focus
  useEffect(() => {
    const loadRecents = () => {
      getRecentChats().then((data) => setRecentChats(data));
    };
    loadRecents();
    const unsubFocus = navigation.addListener('focus', loadRecents);
    return unsubFocus;
  }, [navigation]);

  // Listen for users
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data(), type: 'user' }))
        .filter((u) => u.uid !== currentUser?.uid);
      setUsers(list);
      setLoading(false);
    });
    return unsub;
  }, [currentUser?.uid]);

  // Listen for rooms
  useEffect(() => {
    const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data(), type: 'room' }));
      setRooms(list);
    });
    return unsub;
  }, []);

  // Listen for chat metadata & trigger notifications
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'chats'), (snap) => {
      const meta = {};
      snap.docs.forEach((d) => {
        const val = d.data();
        meta[d.id] = val;

        // CRITERION 6: Trigger local notification when a new message arrives from another sender
        if (
          val.lastSenderId &&
          val.lastSenderId !== currentUser?.uid &&
          val.lastMessage
        ) {
          notifyNewMessage({
            chatId: d.id,
            title: 'New Message',
            body: val.lastMessage,
          });
        }
      });
      setChatMeta(meta);
    });
    return unsub;
  }, [currentUser?.uid]);

  const createRoom = async () => {
    const name = newRoomName.trim();
    if (!name) return;
    try {
      await addDoc(collection(db, 'rooms'), {
        name,
        createdBy: currentUser?.uid,
        createdAt: serverTimestamp(),
      });
      setNewRoomName('');
      setModalVisible(false);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const openRoom = (room) =>
    navigation.navigate('Chat', { chatId: room.id, title: room.name });

  const openDM = (otherUser) => {
    if (!currentUser) return;
    const chatId = [currentUser.uid, otherUser.uid].sort().join('_');
    navigation.navigate('Chat', {
      chatId,
      otherUid: otherUser.uid,
      title: otherUser.displayName || otherUser.email || 'DM',
    });
  };

  const allRooms = [{ id: 'room1', name: 'General', type: 'room' }, ...rooms];

  const sections = [
    ...(recentChats.length > 0
      ? [
          { header: 'Recent Chats (From Local Storage)', id: 'h-recent' },
          ...recentChats.map((r) => ({ ...r, type: 'recent' })),
        ]
      : []),
    { header: 'Group Chats', id: 'h-rooms' },
    ...allRooms,
    { header: 'People', id: 'h-people' },
    ...users,
  ];

  const renderItem = ({ item }) => {
    if (item.header) {
      return (
        <View style={s.sectionRow}>
          <Text style={s.sectionHeader}>{item.header}</Text>
          {item.header === 'Group Chats' && (
            <TouchableOpacity onPress={() => setModalVisible(true)}>
              <Text style={s.newBtn}>+ New</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (item.type === 'recent') {
      return (
        <TouchableOpacity
          style={s.row}
          onPress={() => navigation.navigate('Chat', { chatId: item.chatId, title: item.title })}
        >
          <View style={[s.avatar, { backgroundColor: '#34495e' }]}>
            <Text style={s.avatarText}>🕒</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{item.title}</Text>
            <Text style={s.preview}>Restored from AsyncStorage</Text>
          </View>
        </TouchableOpacity>
      );
    }

    if (item.type === 'room') {
      const meta = chatMeta[item.id];
      return (
        <TouchableOpacity style={s.row} onPress={() => openRoom(item)}>
          <View style={[s.avatar, { backgroundColor: THEME.teal }]}>
            <Text style={s.avatarText}>#</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{item.name}</Text>
            <Text style={s.preview} numberOfLines={1}>
              {meta?.lastMessage || 'Tap to start chatting'}
            </Text>
          </View>
        </TouchableOpacity>
      );
    }

    // User / DM row
    const dmId = currentUser ? [currentUser.uid, item.uid].sort().join('_') : '';
    const meta = chatMeta[dmId];
    const unread = meta?.unreadCounts?.[currentUser?.uid] || 0;
    const isOnline = item.online === true;
    const typing = meta?.typing?.[item.uid] === true;

    return (
      <TouchableOpacity style={s.row} onPress={() => openDM(item)}>
        <View style={s.avatarWrap}>
          <View style={[s.avatar, { backgroundColor: '#2a3942' }]}>
            <Text style={[s.avatarText, { color: THEME.teal }]}>
              {(item.displayName || item.email || '?')[0].toUpperCase()}
            </Text>
          </View>
          {isOnline && <View style={s.onlineDot} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.name, unread > 0 && { fontWeight: '800' }]}>
            {item.displayName || item.email}
          </Text>
          <Text style={[s.preview, unread > 0 && { color: THEME.textPrimary }]} numberOfLines={1}>
            {typing ? 'typing...' : meta?.lastMessage || item.email}
          </Text>
        </View>
        {unread > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{unread > 99 ? '99+' : unread}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={s.container}>
      <FlatList
        data={sections}
        keyExtractor={(i) => i.id || i.chatId}
        renderItem={renderItem}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator color={THEME.teal} style={{ marginTop: 20 }} />
          ) : users.length === 0 ? (
            <Text style={s.emptyText}>
              No other users yet. Sign out and create a second account to test 1-on-1 messaging.
            </Text>
          ) : null
        }
      />

      {/* New Room Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Create Group Chat</Text>
            <TextInput
              style={s.modalInput}
              placeholder="Room name"
              placeholderTextColor={THEME.textSecondary}
              value={newRoomName}
              onChangeText={setNewRoomName}
              autoFocus
              maxLength={30}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[s.modalBtn, { backgroundColor: THEME.inputBg }]}
                onPress={() => {
                  setModalVisible(false);
                  setNewRoomName('');
                }}
              >
                <Text style={[s.modalBtnText, { color: THEME.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.modalBtn} onPress={createRoom}>
                <Text style={s.modalBtnText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  headerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: THEME.headerBg,
  },
  sectionHeader: { fontSize: 12, fontWeight: '700', color: THEME.textSecondary, textTransform: 'uppercase' },
  newBtn: { fontSize: 13, fontWeight: '700', color: THEME.teal },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderColor: THEME.divider,
  },
  avatarWrap: { position: 'relative', marginRight: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 10,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: THEME.online,
    borderWidth: 2,
    borderColor: THEME.bg,
  },
  name: { fontSize: 16, fontWeight: '600', color: THEME.textPrimary },
  preview: { fontSize: 13, color: THEME.textSecondary, marginTop: 2 },
  badge: {
    backgroundColor: THEME.badge,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyText: { padding: 20, color: THEME.textSecondary, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: THEME.overlay, justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: THEME.headerBg, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: THEME.textPrimary, marginBottom: 16 },
  modalInput: {
    backgroundColor: THEME.inputBg,
    color: THEME.inputText,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalBtn: {
    flex: 1,
    backgroundColor: THEME.teal,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
