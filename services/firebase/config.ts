// src/services/firebase/config.ts
// React Native Firebase singletons for Expo + RNFirebase

import firebaseApp from '@react-native-firebase/app';
import authMod from '@react-native-firebase/auth';
import firestoreMod from '@react-native-firebase/firestore';
import analyticsMod from '@react-native-firebase/analytics';
import remoteConfigMod from '@react-native-firebase/remote-config';
import crashlyticsMod from '@react-native-firebase/crashlytics';

// Initialize app (RNFirebase auto-inits using native google-services files).
// This call ensures the default app exists; no web-style config object needed[1].
export const app = firebaseApp.app();

// Export module singletons
export const auth = authMod;
export const firestore = firestoreMod;
export const analytics = analyticsMod;
export const remoteConfig = remoteConfigMod;
export const crashlytics = crashlyticsMod;

// Optional: Remote Config defaults and settings (serializable values only)
export async function initRemoteConfig() {
  try {
    await remoteConfig().setDefaults({
      ad_frequency: 3,
      daily_challenge_reward: 50,
      hint_costs: JSON.stringify({
        reveal_letter: 10,
        reveal_word: 25,
        highlight_category: 15,
        remove_incorrect: 20,
        shuffle_letters: 5,
        show_first_letter: 8,
      }),
      life_regen_time: 30,
      max_lives: 5,
      bonus_word_multiplier: 1.5,
      feature_flags: JSON.stringify({
        crossword_mode: true,
        daily_challenges: true,
        leaderboards: true,
        achievements: true,
      }),
    });

    await remoteConfig().setConfigSettings({
      minimumFetchIntervalMillis: __DEV__ ? 0 : 60 * 60 * 1000, // 1 hour in prod
    });

    await remoteConfig().fetchAndActivate();
  } catch (e) {
    console.warn('Remote Config init failed:', e);
  }
}
