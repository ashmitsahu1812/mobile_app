import { View, Text, FlatList, TouchableOpacity } from 'react-native';

const dummyChats = [{ id: 'room1', name: 'General' }];

export default function ChatListScreen({ navigation }) {
  const renderItem = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('Chat', { chatId: item.id })}>
      <View style={{ padding: 15, borderBottomWidth: 1, borderColor: '#ddd' }}>
        <Text>{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <FlatList data={dummyChats} keyExtractor={(i) => i.id} renderItem={renderItem} />
  );
}

