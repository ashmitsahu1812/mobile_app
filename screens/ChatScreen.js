import { useEffect, useState } from 'react';
import { View, FlatList, TextInput, Button, Text } from 'react-native';
import { collection, addDoc, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

export default function ChatScreen({ route }) {
  const { chatId } = route.params;
  const [msg, setMsg] = useState('');
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt'));
    const unsub = onSnapshot(q, snap => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
    });
    return unsub;
  }, [chatId]);

  const send = async () => {
    if (!msg) return;
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      text: msg,
      createdAt: new Date(),
      uid: auth.currentUser?.uid || 'unknown',
    });
    setMsg('');
  };

  const renderItem = ({ item }) => (
    <View style={{ padding: 8, backgroundColor: item.uid === auth.currentUser?.uid ? '#e0ffe0' : '#fff', marginBottom: 4, borderRadius: 4 }}>
      <Text>{item.text}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 10 }}>
      <FlatList data={messages} keyExtractor={i => i.id} renderItem={renderItem} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput
          style={{ flex: 1, borderWidth: 1, padding: 5, marginRight: 5 }}
          placeholder="Message"
          value={msg}
          onChangeText={setMsg}
        />
        <Button title="Send" onPress={send} />
      </View>
    </View>
  );
}

