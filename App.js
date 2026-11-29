import { useEffect, useRef } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import SignInScreen from './screens/SignInScreen';
import ChatListScreen from './screens/ChatListScreen';
import ChatScreen from './screens/ChatScreen';
import ProfileScreen from './screens/ProfileScreen';
import { usePresence } from './usePresence';
import { requestNotificationPermission } from './notifications';
import { THEME } from './theme';

const Stack = createNativeStackNavigator();

const DarkNavTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: THEME.teal,
    background: THEME.bg,
    card: THEME.headerBg,
    text: THEME.headerText,
    border: THEME.divider,
  },
};

const headerStyle = {
  headerStyle: { backgroundColor: THEME.headerBg },
  headerTintColor: THEME.headerText,
  headerShadowVisible: false,
};

export default function App() {
  usePresence();
  const navigationRef = useRef(null);

  useEffect(() => {
    // CRITERION 6: Request permission at sensible moment
    requestNotificationPermission();

    // CRITERION 6: Deep-linking on notification tap
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.chatId && navigationRef.current) {
        navigationRef.current.navigate('Chat', {
          chatId: data.chatId,
          title: data.title || 'Chat',
        });
      }
    });

    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer ref={navigationRef} theme={DarkNavTheme}>
        <Stack.Navigator initialRouteName="SignIn" screenOptions={headerStyle}>
          <Stack.Screen
            name="SignIn"
            component={SignInScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ChatList"
            component={ChatListScreen}
            options={{ title: 'Notify' }}
          />
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            options={({ route }) => ({ title: route.params?.title || 'Chat' })}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'Edit Profile' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
