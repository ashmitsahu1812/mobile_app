import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFT_PREFIX = '@notify_draft_';
const RECENT_CHATS_KEY = '@notify_recent_chats';

export async function saveDraft(chatId, text) {
  try {
    const key = `${DRAFT_PREFIX}${chatId}`;
    if (!text || !text.trim()) {
      await AsyncStorage.removeItem(key);
    } else {
      const payload = JSON.stringify({
        text,
        updatedAt: new Date().toISOString(),
      });
      await AsyncStorage.setItem(key, payload);
    }
  } catch (err) {
    console.warn('AsyncStorage saveDraft error:', err);
  }
}

export async function getDraft(chatId) {
  try {
    const key = `${DRAFT_PREFIX}${chatId}`;
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return parsed?.text || '';
  } catch (err) {
    console.warn('AsyncStorage getDraft error:', err);
    return '';
  }
}

export async function recordRecentChat(chatId, title) {
  try {
    const raw = await AsyncStorage.getItem(RECENT_CHATS_KEY);
    let list = raw ? JSON.parse(raw) : [];
    list = list.filter((c) => c.chatId !== chatId);
    list.unshift({ chatId, title, openedAt: new Date().toISOString() });
    if (list.length > 5) list = list.slice(0, 5);
    await AsyncStorage.setItem(RECENT_CHATS_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('AsyncStorage recordRecentChat error:', err);
  }
}

export async function getRecentChats() {
  try {
    const raw = await AsyncStorage.getItem(RECENT_CHATS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('AsyncStorage getRecentChats error:', err);
    return [];
  }
}
