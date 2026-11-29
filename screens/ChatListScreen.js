import { useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { signOut } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

const DEFAULT_ROOMS = [{ id: 'room1', name: 'General', type: 'room' }];

export default function ChatListScreen({ navigation }) {
  const [users, setUsers] = useState([]);
  const [chatMeta, setChatMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const currentUser = auth.currentUser;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={async () => {
            await signOut(auth);
            navigation.replace('SignIn');
          }}
          style={{ paddingHorizontal: 8 }}
        >
          <Text style={{ color: '#d93025', fontWeight: '600' }}>Sign Out</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data(), type: 'user' }))
          .filter((u) => u.uid !== currentUser?.uid);
        setUsers(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        Alert.alert('Firestore Error', err.message);
      }
    );

    const unsubChats = onSnapshot(
      collection(db, 'chats'),
      (snap) => {
        const meta = {};
        snap.docs.forEach((d) => {
          meta[d.id] = d.data();
        });
        setChatMeta(meta);
      },
      (err) => {
        console.warn('Chat metadata error:', err.message);
      }
    );

    return () => {
      unsubUsers();
      unsubChats();
    };
  }, [currentUser?.uid]);

  const openRoom = (room) => {
    navigation.navigate('Chat', {
      chatId: room.id,
      title: room.name,
    });
  };

  const openDirectMessage = (otherUser) => {
    if (!currentUser) return;
    const chatId = [currentUser.uid, otherUser.uid].sort().join('_');
    navigation.navigate('Chat', {
      chatId,
      otherUid: otherUser.uid,
      title: otherUser.displayName || otherUser.email || 'Direct Message',
    });
  };

  const items = [
    { header: 'Rooms', id: 'header-rooms' },
    ...DEFAULT_ROOMS,
    { header: 'People', id: 'header-people' },
    ...users,
  ];

  const renderItem = ({ item }) => {
    if (item.header) {
      return <Text style={styles.sectionHeader}>{item.header}</Text>;
    }

    if (item.type === 'room') {
      const meta = chatMeta[item.id];
      return (
        <TouchableOpacity style={styles.row} onPress={() => openRoom(item)}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>#</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.subtext} numberOfLines={1}>
              {meta?.lastMessage || 'Public group chat'}
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      );
    }

    const dmChatId = currentUser ? [currentUser.uid, item.uid].sort().join('_') : '';
    const meta = chatMeta[dmChatId];
    const unreadCount = meta?.unreadCounts?.[currentUser?.uid] || 0;

    return (
      <TouchableOpacity style={styles.row} onPress={() => openDirectMessage(item)}>
        <View style={[styles.avatar, { backgroundColor: '#e6f4ea' }]}>
          <Text style={[styles.avatarText, { color: '#137333' }]}>
            {(item.displayName || item.email || '?')[0].toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, unreadCount > 0 && styles.unreadName]}>
            {item.displayName || item.email}
          </Text>
          <Text
            style={[styles.subtext, unreadCount > 0 && styles.unreadSubtext]}
            numberOfLines={1}
          >
            {meta?.lastMessage || item.email}
          </Text>
        </View>
        {unreadCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
          </View>
        ) : (
          <Text style={styles.chevron}>›</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {currentUser ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Signed in as {currentUser.email}</Text>
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator style={{ marginTop: 20 }} />
          ) : users.length === 0 ? (
            <Text style={styles.emptyText}>
              No other users yet. Create a second account on another device (or sign out and
              create one) to text someone directly, or tap General above!
            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  banner: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
  },
  bannerText: {
    fontSize: 12,
    color: '#475569',
  },
  sectionHeader: {
    backgroundColor: '#f8fafc',
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e8f0fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1967d2',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  unreadName: {
    fontWeight: '700',
  },
  subtext: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  unreadSubtext: {
    color: '#111',
    fontWeight: '600',
  },
  badge: {
    backgroundColor: '#007AFF',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  chevron: {
    fontSize: 22,
    color: '#94a3b8',
  },
  emptyText: {
    padding: 20,
    color: '#64748b',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
  },
});
