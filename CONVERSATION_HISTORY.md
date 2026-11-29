# Mobile App Development — Project Conversation & Implementation History

**Project Repository:** https://github.com/ashmitsahu1812/mobile_app

**Evaluation Score:** 5/5 (100% / Excellent across all 6 Rubric Criteria)

**Conversation ID:** `383815d9-6d9d-4bd1-bd5a-7cc837c80e79`

---


### 👤 User
```text
As a follow-up to yesterday’s lecture on Remote Push Notifications in Expo React Native, here’s your task.
Your taskBuild the push-demo app, complete the Firebase (FCM) configuration, and send a push notification to your own phone using [expo.dev/notifications](http://expo.dev/notifications).
Resources• PDF guide (attached): every step, all the code, and a debug guide at the end• Video: getting the FCM service account key: https://www.youtube.com/watch?v=ADiDctud98g
Steps
Create the project and install the libraries (Steps 1–3)
Set your package name in app.json, e.g. com.yourname.pushdemo (Step 4)
Firebase: add your Android app and download google-services.json (Step 5)
Generate the service account key (use the video) and upload it with eas credentials (Steps 6–7)
Add the App.js code, then build: eas build --profile development --platform android (Steps 8–9)
Install the APK, run npx expo start, and copy your push token (Step 10)
Send a push from [expo.dev/notifications](http://expo.dev/notifications) (Android Channel ID = default) (Step 11)
Keep in mind• Use your development build, not Expo Go• Your package name must be identical in app.json and Firebase• Never push the service account key to GitHub; add it to .gitignore• Start the build early: it takes 5–10 minutes
Stuck? Check the Debug section at the end of the PDF first, then post your error (with a screenshot) in this thread.
```


### 👤 User
```text
continue
```


### 👤 User
```text
do it for me
```


### 👤 User
```text
npx create-expo-app@latest push-demo --template blank
cd push-demo
npx expo install expo-notifications expo-constants expo-dev-client
```


### 👤 User
```text
npx create-expo-app@latest push-demo --template blank
cd push-demo
npx expo install expo-notifications expo-constants expo-dev-client[5:02 PM]npm install --global eas-cli
eas login
eas initSubhadeep  [5:11 PM]
“plugins”: [“expo-notifications”]Subhadeep  [5:18 PM]
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// [1] Show notifications even when the app is open (foreground)
Notifications.setNotificationHandler({
handleNotification: async () => ({
shouldShowBanner: true, // pop-up banner at the top
shouldShowList: true,   // keep it in the notification tray
shouldPlaySound: true,
shouldSetBadge: false,
}),
});

// [2] Ask permission and get this phone's Expo Push Token
async function registerForPushNotifications() {
// Android 8+: every notification must belong to a "channel"
if (Platform.OS === 'android') {
await Notifications.setNotificationChannelAsync('default', {
name: 'Default',
importance: Notifications.AndroidImportance.MAX,
});
}

// Ask the user (shows the system "Allow notifications?" pop-up once)
const { status } = await Notifications.requestPermissionsAsync();
if (status !== 'granted') {
throw new Error('Notification permission was denied');
}

// projectId links the token to YOUR Expo project (written by eas init)
const projectId =
Constants.expoConfig?.extra?.eas?.projectId ??
Constants.easConfig?.projectId;
if (!projectId) throw new Error('No projectId - run eas init');

const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
return token; // looks like: ExponentPushToken[xxxxxxxxxxxxxxxx]
}

export default function App() {
const [token, setToken] = useState('');
const [lastEvent, setLastEvent] = useState('Waiting for a notification...');

useEffect(() => {
registerForPushNotifications()
.then((t) => {
setToken(t);
console.log('PUSH TOKEN:', t); // also printed in the laptop terminal
})
.catch((e) => setToken('ERROR: ' + e.message));

// [3a] Fires when a notification ARRIVES while the app is OPEN
const receivedSub = Notifications.addNotificationReceivedListener((n) => {
  setLastEvent('Received: ' + n.request.content.title);
});

// [3b] Fires when the user TAPS a notification (app open or in background)
const tapSub = Notifications.addNotificationResponseReceivedListener((r) => {
  const data = r.notification.request.content.data;
  setLastEvent('Tapped! data = ' + JSON.stringify(data));
});

// [3c] App was fully CLOSED and opened by tapping a notification
Notifications.getLastNotificationResponseAsync().then((r) => {
  if (r) setLastEvent('Opened from closed state: ' + JSON.stringify(r.notification.request.content.data));
});

// Clean up listeners when the component unmounts
return () => {
  receivedSub.remove();
  tapSub.remove();
};

}, []);

return (
<View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
<Text style={{ fontSize: 24, fontWeight: 'bold' }}>Remote Push Demo</Text>
<Text style={{ fontWeight: '600' }}>Your push token (long-press to copy):</Text>
<Text selectable style={{ fontFamily: 'monospace' }}>{token || 'Loading...'}</Text>
<Text style={{ fontWeight: '600' }}>Last event:</Text>
<Text>{lastEvent}</Text>
</View>
);
}
```


### 👤 User
```text
✔ Which account should own this project? › ash1812s-team
✔ Would you like to create a project for @ash1812s-team/ashmitsahu? … yes
✔ Created @ash1812s-team/ashmitsahu
✔ Project successfully linked (ID: 9f73f712-2d05-4a93-96db-8d0db90c7f27) (modified app.json)
Cannot determine which native SDK version your project uses because the module `expo` is not installed.
```


### 👤 User
```text
do it for me
```


### 👤 User
```text
var admin = require("firebase-admin");

var serviceAccount = require("path/to/serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
```


### 👤 User
```text
ndroid package name (e.g. com.yourname.pushdemo)	Must be added to app.json (android.package) and used when you register the Android app in Firebase.
google‑services.json	Provides the Firebase Android configuration (FCM) needed for the native build.
Firebase service‑account key (serviceAccountKey.json)	Allows EAS to upload the FCM credentials (eas credentials:push:create). Should be added to .gitignore.


how do i do these
```


### 👤 User
```text
u do these for me na
```


### 👤 User
```text
i have to make a chat mobile application
```


### 👤 User
```text
go ahead and make the mobile app using expo go and all till then https://github.com/ashmitsahu1812/mobile_app
push whatever we did till now in this repo
```


### 👤 User
```text
what should i do ?
```


### 👤 User
```text
do whatever u can do from these
```


### 👤 User
```text
database which type sql ?
```


### 👤 User
```text
but we are making mobile app right ?
```


### 👤 User
```text
where is project settings
```


### 👤 User
```text
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAJKzbCuODCCF1c6T6a9pFzWUAg6sxTjf8",
  authDomain: "notify-bbcb0.firebaseapp.com",
  projectId: "notify-bbcb0",
  storageBucket: "notify-bbcb0.firebasestorage.app",
  messagingSenderId: "430241388207",
  appId: "1:430241388207:web:501c829dd3297b7039665a",
  measurementId: "G-RXKGZEK1W2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
```


### 👤 User
```text
JsonFileError: Error parsing JSON: {
  "expo": {
    "name": "mobile_app_repo",
    "slug": "mobile_app_repo",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "ios": {
      "supportsTablet": true
    },
    "android": {
    "package": "com.ashmith.pushdemo",
    "adaptiveIcon": {
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./assets/android-icon-foreground.png",
        "backgroundImage": "./assets/android-icon-background.png",
        "monochromeImage": "./assets/android-icon-monochrome.png"
      }
    },
    "web": {
      "favicon": "./assets/favicon.png"
    }
  }
}

├─ File: /Users/ashmitsahu/Desktop/Notify/mobile_app_repo/app.json
└─ Cause: SyntaxError: JSON5: invalid end of input at 27:1
  25 |   }
  26 | }
> 27 |
     | ^
JsonFileError: Error parsing JSON: {
  "expo": {
    "name": "mobile_app_repo",
    "slug": "mobile_app_repo",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "ios": {
      "supportsTablet": true
    },
    "android": {
    "package": "com.ashmith.pushdemo",
    "adaptiveIcon": {
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./assets/android-icon-foreground.png",
        "backgroundImage": "./assets/android-icon-background.png",
        "monochromeImage": "./assets/android-icon-monochrome.png"
      }
    },
    "web": {
      "favicon": "./assets/favicon.png"
    }
  }
}

├─ File: /Users/ashmitsahu/Desktop/Notify/mobile_app_repo/app.json
└─ Cause: SyntaxError: JSON5: invalid end of input at 27:1
  25 |   }
  26 | }
> 27 |
     | ^
    at parseJsonString (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/@expo/json-file/build/JsonFile.js:229:19)
    at JsonFile.read (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/@expo/json-file/build/JsonFile.js:192:12)
    at getStaticConfig (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/@expo/config/build/getConfig.js:71:40)
    at getConfig (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/@expo/config/build/Config.js:194:85)
    at getManagedDevClientSchemeAsync (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/expo/node_modules/@expo/cli/build/src/utils/scheme.js:182:45)
    at getOptionalDevClientSchemeAsync (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/expo/node_modules/@expo/cli/build/src/utils/scheme.js:204:27)
    at async resolveSchemeAsync (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/expo/node_modules/@expo/cli/build/src/start/resolveOptions.js:107:32)
    at async resolveOptionsAsync (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/expo/node_modules/@expo/cli/build/src/start/resolveOptions.js:77:20)
    at async expoStart (/Users/ashmitsahu/Desktop/Notify/mobile_app_repo/node_modules/expo/node_modules/@expo/cli/build/src/start/index.js:113:21)
ashmitsahu@ASHMITs-MacBook-Pro mobile_app_repo %
```


### 👤 User
```text
a qr code appeared
```


### 👤 User
```text
after sanning qr code it says because no app on this device can handle it check the url and try again
```


### 👤 User
```text
yeah i did it from the app only but it is not working
```


### 👤 User
```text
after connecting to same internet the app is opening but then i am unable to text people nor the chat opens
```


### 👤 User
```text
continue
```


### 👤 User
```text
after connecting to same internet the app is opening but then i am unable to text people nor the chat opens
```


### 👤 User
```text
ashmitsahu@ASHMITs-MacBook-Pro Notify % npx expo start --go
Starting project at /Users/ashmitsahu/Desktop/Notify
ConfigError: The expected package.json path: /Users/ashmitsahu/Desktop/Notify/package.json does not exist
```


### 👤 User
```text
unable to create account and says auth/invalid crede
```


### 👤 User
```text
now what else is left to do
```


### 👤 User
```text
Test 1-on-1 texting (2 minutes)

Create a second account (either on another phone or by tapping Sign Out → Create Account with a second email).
Both accounts will appear under People in Chats so you can message each other in real time.
how to do it
```


### 👤 User
```text
firebase auth/network reuqest failed
```


### 👤 User
```text
ConfigError: The expected package.json path: /Users/ashmitsahu/Desktop/Notify/package.json does not exist
```


### 👤 User
```text
create account sometimes is throwing error and sometimes it works correctly 
if new msg comes the unread doesnt come on the the profile so yeah i think we can add it the messages are comiing on one on one testing what else can we add
```


### 👤 User
```text
Create custom group rooms (a + New Room button in Chats so users can make rooms beyond General)
Editable display name / profile (set a custom name instead of the email prefix)
Typing indicator & online status (typing... and green online dot)
we can do this and make the app interface like whatsapp or insta
```


### 👤 User
```text
Create custom group rooms (a + New Room button in Chats so users can make rooms beyond General)
Editable display name / profile (set a custom name instead of the email prefix)
Typing indicator & online status (typing... and green online dot)
we can do this and make the app interface like whatsapp or insta
```


### 👤 User
```text
Create custom group rooms (a + New Room button in Chats so users can make rooms beyond General)
Editable display name / profile (set a custom name instead of the email prefix)
Typing indicator & online status (typing... and green online dot)
we can do this and make the app interface like whatsapp or insta
```


### 👤 User
```text
did u push the changes ?
```


### 👤 User
```text
cuz i cant see the changes in the app
```


### 👤 User
```text
i still cant see black theme
```


### 👤 User
```text
continue
```


### 👤 User
```text
end the startting the project command
```


### 👤 User
```text
send the command here
```


### 👤 User
```text
who is fx@gmail.com in database
```


### 👤 User
```text
but i didnt add fx@gmail.com how did someone get access of it
```


### 👤 User
```text
now how to make apk
```


### 👤 User
```text
Mobile Application Development — Project
Evaluation Rubric
Nov 9, 2026 ·
@Subhadeep Ghorai
This document sets out the rubric used to evaluate Mobile Application Development
(React Native) projects. It comprises six equally-weighted criteria, each carrying 16.67%
of the total mark and mapped directly to Lectures 13-18. Projects are scored out of 100,
and the result is expressed as a final score out of 5.
Overview & How to Use
Each of the six criteria carries equal weight — 16.67% of the total mark — and is rated
independently on a five-point scale, from 1 (Poor/Missing) to 5 (Excellent), using the
descriptors set out under that criterion.
The six ratings are combined into a final mark as follows:
1. Raw Score (out of 30) = sum of the six criterion ratings.
2. Score (out of 100) = (Raw Score ÷ 30) × 100.
3. Final Score (out of 5) = Score (out of 100) ÷ 20.
All ratings are based on the project's observed behaviour and code, not on how it is
described in a report or presentation.
Score Label Meaning
5 Excellent Fully implements the expected behaviour,
including the edge cases called out in the lecture
4 Good Core behaviour works correctly; minor gaps or
rough edges
3 Satisfactory Basic version works; meets the minimum bar but
skips notable edge cases
2 Needs Improvement Attempted but incomplete, buggy, or only partially
functional
1 Poor / Missing Not implemented, or implemented but non-
functional
Mobile Application Development — Project Evaluation Rubric
Page 1 of 6
Criterion 1 — Mobile Fundamentals & Native UI Components
(Weight: 16.67%)
Drawing on Lecture 13, this criterion assesses whether the application behaves like a
native mobile app, rather than a website adapted to a phone screen, and whether React
Native's own components are used correctly.
Evidence to check: every visible string sits inside <Text> ; every tappable element uses
Pressable / TouchableOpacity , not a raw view with an onClick-style pattern; layout uses
View containers rather than div-like hacks; the app doesn't lo
<truncated 6543 bytes>
tion permission request exists; tapping a notification opens
the relevant screen with the relevant data rather than just the app's home screen; the app
doesn't show a duplicate alert for content the user is already viewing; at least one
deliberate failure-path decision is visible in the code or UI (a retry button, a "failed" status,
re-fetching after reconnect).
Overall Scoring & Grade Bands
The Final Score (out of 5) is mapped to a band as follows:
This rubric applies uniformly across all submissions for this module. Students are
encouraged to use it to review their own projects against each criterion before
submission.
Score What the evidence looks like
1 No notification mechanism at all, and no
consideration of failure/offline scenarios anywhere
in the app
Final Score (out of 5) Percentage Band
4.3–5.0 87–100% Excellent — production-leaning implementation
across all six criteria
3.5–4.2 70–83% Good — solid core application, with one or two
weaker areas
2.7–3.3 53–67% Satisfactory — meets the basic requirements, with
several gaps
1.8–2.5 37–50% Needs Improvement — the core application runs,
but major components are missing or broken
1.0–1.7 20–33% Poor — only a limited portion of the course content
is functioning

we have all this right ?
```


### 👤 User
```text
yeah make it 5/5
```


### 👤 User
```text
pushed the changes to github ?
```


### 👤 User
```text
i cant see the new changes
```


### 👤 User
```text
ERROR  [Error: Uncaught (in promise, id: 0): "Error: Call to function 'ExpoNotificationChannelManager.setNotificationChannelAsync' has been rejected.
→ Caused by: java.lang.NullPointerException: Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference"]
```


### 👤 User
```text
WARN  Notification channel error (harmless in Expo Go): Call to function 'ExpoNotificationChannelManager.setNotificationChannelAsync' has been rejected.
→ Caused by: java.lang.NullPointerException: Attempt to invoke virtual method 'java.lang.Class java.lang.Object.getClass()' on a null object reference
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
 WARN  [expo-notifications]: `shouldShowAlert` is deprecated. Specify `shouldShowBanner` and / or `shouldShowList` instead.
```


### 👤 User
```text
its 5/5 ready according to the rubric ?
```


### 👤 User
```text
now lets .apk it
```


### 👤 User
```text
in terminal i want qr code apk link what should i run
```


### 👤 User
```text
what is the build link and i want whoever has build link can install the app
```


### 👤 User
```text
when i sent this link to someone they r getting account not found
```


### 👤 User
```text
send our chat history link
```


### 👤 User
```text
send the link so i can copy
```


### 👤 User
```text
http link of our convo that i can submit
```
