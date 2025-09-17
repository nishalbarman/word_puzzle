// src/services/firebase/config.ts - Firebase Configuration

import { initializeApp, getApps } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { getAnalytics } from '@react-native-firebase/analytics';
import { getRemoteConfig } from '@react-native-firebase/remote-config';
import { crashlytics } from '@react-native-firebase/crashlytics';

// Firebase configuration object
// Replace with your actual Firebase config
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "wordpuzzle-master.firebaseapp.com",
  projectId: "wordpuzzle-master",
  storageBucket: "wordpuzzle-master.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:ios:abcd1234efgh5678",
  measurementId: "G-ABCD1234EF"
};

// Initialize Firebase
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize Firebase services
export const auth = getAuth(app);
export const firestore = getFirestore(app);
export const analytics = getAnalytics(app);
export const remoteConfig = getRemoteConfig(app);
export const crashlyticsInstance = crashlytics();

// Remote config defaults
const remoteConfigDefaults = {
  ad_frequency: 3,
  daily_challenge_reward: 50,
  hint_costs: JSON.stringify({
    reveal_letter: 10,
    reveal_word: 25,
    highlight_category: 15,
    remove_incorrect: 20,
    shuffle_letters: 5,
    show_first_letter: 8
  }),
  life_regen_time: 30,
  max_lives: 5,
  bonus_word_multiplier: 1.5,
  feature_flags: JSON.stringify({
    crossword_mode: true,
    daily_challenges: true,
    leaderboards: true,
    achievements: true
  })
};

// Set remote config defaults
remoteConfig().setDefaults(remoteConfigDefaults);

// Configure remote config settings
remoteConfig().setConfigSettings({
  minimumFetchIntervalMillis: __DEV__ ? 0 : 3600000, // 1 hour in production, immediate in dev
});

export default app;

// Constants
export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  USER_STATS: 'userStats',
  LEVELS: 'levels',
  DAILY_CHALLENGES: 'dailyChallenges',
  LEADERBOARDS: 'leaderboards',
  ACHIEVEMENTS: 'achievements',
  GAME_SESSIONS: 'gameSessions',
  ANALYTICS_EVENTS: 'analyticsEvents',
} as const;

// Firestore subcollections
export const FIRESTORE_SUBCOLLECTIONS = {
  USER_PROGRESS: 'progress',
  USER_ACHIEVEMENTS: 'achievements',
  USER_PURCHASES: 'purchases',
  USER_SESSIONS: 'sessions',
} as const;