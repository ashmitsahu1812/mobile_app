import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Foreground notification configuration
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let activeChatId = null;

export function setActiveChatId(id) {
  activeChatId = id;
}

export function getActiveChatId() {
  return activeChatId;
}

export async function requestNotificationPermission() {
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Messages',
        importance: Notifications.AndroidImportance.MAX,
      });
    } catch (err) {
      console.warn('Notification channel error (harmless in Expo Go):', err.message);
    }
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (err) {
    console.warn('Notification permissions error:', err.message);
    return false;
  }
}

export async function notifyNewMessage({ chatId, title, body }) {
  // CRITERION 6: Avoid duplicate/redundant alert if user is currently inside this chat!
  if (activeChatId === chatId) {
    return;
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'New Message',
        body: body || 'You received a new message',
        data: { chatId, title },
        sound: true,
      },
      trigger: null, // show immediately
    });
  } catch (err) {
    console.warn('Local notification error:', err);
  }
}
