import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import SignInScreen from './screens/SignInScreen';
import ChatListScreen from './screens/ChatListScreen';
import ChatScreen from './screens/ChatScreen';
import ProfileScreen from './screens/ProfileScreen';
import { usePresence } from './usePresence';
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

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer theme={DarkNavTheme}>
        <Stack.Navigator
          initialRouteName="SignIn"
          screenOptions={headerStyle}
        >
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
