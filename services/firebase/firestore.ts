// src/services/firebase/firestore.ts

import {
  FirebaseFirestoreTypes,
  getFirestore,
} from '@react-native-firebase/firestore';
 // Make sure config.ts exports `firestore` from @react-native-firebase/firestore

// Types (adjust to your app’s types if needed)
export type UserProfile = {
  displayName?: string;
  email?: string;
  avatar?: string;
  isAnonymous?: boolean;
  createdAt?: number;    // store as number (ms) for serializability
  lastLoginAt?: number;  // store as number (ms)
};

export type GameProgress = {
  levelId: string;
  gameMode: string; // 'wordConnect' | 'crossword' | etc.
  score: number;
  stars: number;    // 0-3
  completedAt: number; // ms since epoch
  stats?: any;      // snapshot of UserStats (ensure serializable)
};

export type AchievementDoc = {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  unlockedAt: number; // ms
};

export type UserData = {
  profile?: UserProfile;
  totals?: {
    coins?: number;
    gems?: number;
  };
  // Extend as needed
};

const col = {
  USERS: 'users',
  USER_STATS: 'userStats',
  LEVELS: 'levels',
  DAILY_CHALLENGES: 'dailyChallenges',
  LEADERBOARDS: 'leaderboards',
  ACHIEVEMENTS: 'achievements',
  GAME_SESSIONS: 'gameSessions',
  ANALYTICS_EVENTS: 'analyticsEvents',
} as const;

const sub = {
  USER_PROGRESS: 'progress',
  USER_ACHIEVEMENTS: 'achievements',
  USER_PURCHASES: 'purchases',
  USER_SESSIONS: 'sessions',
} as const;

// Helpers
const nowMs = () => Date.now();

const toNumberTimestamp = (
  ts?: FirebaseFirestoreTypes.Timestamp | number,
): number | undefined => {
  if (!ts) return undefined;
  if (typeof ts === 'number') return ts;
  return ts.toMillis();
};

// Service
class FirestoreService {
  // Profiles
  async createUserProfile(userId: string, profile: Partial<UserProfile>): Promise<void> {
    const ref = getFirestore().collection(col.USERS).doc(userId);
    const data: UserProfile = {
      displayName: profile.displayName,
      email: profile.email,
      avatar: profile.avatar,
      isAnonymous: profile.isAnonymous ?? true,
      createdAt: profile.createdAt ?? nowMs(),
      lastLoginAt: profile.lastLoginAt ?? nowMs(),
    };
    await ref.set({ profile: data }, { merge: true });
  }

  async updateUserProfile(userId: string, profile: Partial<UserProfile>): Promise<void> {
    const ref = getFirestore().collection(col.USERS).doc(userId);
    const payload: Partial<UserProfile> = {
      ...profile,
      lastLoginAt: profile.lastLoginAt ?? nowMs(),
    };
    await ref.set({ profile: payload }, { merge: true });
  }

  async getUserData(userId: string): Promise<Partial<UserData>> {
    const ref = getFirestore().collection(col.USERS).doc(userId);
    const snap = await ref.get();
    if (!snap.exists) return {};
    const data = snap.data() || {};
    // Normalize timestamps as numbers
    const profile: UserProfile | undefined = data.profile
      ? {
          ...data.profile,
          createdAt: toNumberTimestamp(data.profile.createdAt),
          lastLoginAt: toNumberTimestamp(data.profile.lastLoginAt),
        }
      : undefined;

    return {
      profile,
      totals: data.totals || {},
    };
  }

  async syncUserData(userId: string, userState: any): Promise<void> {
    // Persist only serializable and necessary parts
    const ref = getFirestore().collection(col.USERS).doc(userId);
    const payload: Partial<UserData> = {
      totals: {
        coins: userState?.coins ?? 0,
        gems: userState?.gems ?? 0,
      },
    };
    await ref.set(payload, { merge: true });
  }

  // Progress
  async saveGameProgress(userId: string, progress: GameProgress): Promise<void> {
    const progressCol = getFirestore()
      .collection(col.USERS)
      .doc(userId)
      .collection(sub.USER_PROGRESS);

    const docId = `${progress.gameMode}_${progress.levelId}`;
    const ref = progressCol.doc(docId);

    const payload: GameProgress = {
      ...progress,
      completedAt: progress.completedAt ?? nowMs(),
      score: Math.max(0, progress.score),
      stars: Math.max(0, Math.min(3, progress.stars)),
    };

    await ref.set(payload, { merge: true });
  }

  async getGameProgress(userId: string, gameMode: string, levelId: string): Promise<GameProgress | null> {
    const ref = getFirestore()
      .collection(col.USERS)
      .doc(userId)
      .collection(sub.USER_PROGRESS)
      .doc(`${gameMode}_${levelId}`);

    const snap = await ref.get();
    if (!snap.exists) return null;
    const data = snap.data() as GameProgress;
    return {
      ...data,
      completedAt: toNumberTimestamp(data.completedAt) ?? nowMs(),
    };
  }

  async listProgress(userId: string, gameMode?: string, limit = 50): Promise<GameProgress[]> {
    let q = getFirestore()
      .collection(col.USERS)
      .doc(userId)
      .collection(sub.USER_PROGRESS)
      .orderBy('completedAt', 'desc') as FirebaseFirestoreTypes.Query;

    if (gameMode) {
      q = q.where('gameMode', '==', gameMode);
    }

    const snap = await q.limit(limit).get();
    return snap.docs.map((d) => {
      const data = d.data() as GameProgress;
      return {
        ...data,
        completedAt: toNumberTimestamp(data.completedAt) ?? nowMs(),
      };
    });
  }

  // Achievements
  async unlockAchievement(userId: string, achievementId: string): Promise<AchievementDoc> {
    const achRef = getFirestore()
      .collection(col.USERS)
      .doc(userId)
      .collection(sub.USER_ACHIEVEMENTS)
      .doc(achievementId);

    const snap = await achRef.get();
    if (snap.exists()) {
      const data = snap.data() as AchievementDoc;
      return { ...data, unlockedAt: toNumberTimestamp(data.unlockedAt) ?? nowMs() };
    }

    const doc: AchievementDoc = {
      id: achievementId,
      name: achievementId,
      description: '',
      icon: '',
      unlockedAt: nowMs(),
    };
    await achRef.set(doc, { merge: true });
    return doc;
  }

  async deleteUserData(userId: string): Promise<void> {
    // Deletes the user root doc and known subcollections (limited clean-up)
    const userDocRef = getFirestore().collection(col.USERS).doc(userId);
    const batch = getFirestore().batch();

    // Delete known subcollections documents (progress, achievements)
    const progressSnap = await userDocRef.collection(sub.USER_PROGRESS).get();
    progressSnap.forEach((d) => batch.delete(d.ref));

    const achSnap = await userDocRef.collection(sub.USER_ACHIEVEMENTS).get();
    achSnap.forEach((d) => batch.delete(d.ref));

    // Finally delete the user doc
    batch.delete(userDocRef);

    await batch.commit();
  }

  // Leaderboards (example)
  async submitLeaderboardScore(boardId: string, userId: string, score: number): Promise<void> {
    const ref = getFirestore().collection(col.LEADERBOARDS).doc(boardId).collection('scores').doc(userId);
    const payload = {
      userId,
      score: Math.max(0, score),
      updatedAt: nowMs(),
    };
    await ref.set(payload, { merge: true });
  }

  async topLeaderboard(boardId: string, limit = 50): Promise<Array<{ userId: string; score: number }>> {
    const snap = await getFirestore()
      .collection(col.LEADERBOARDS)
      .doc(boardId)
      .collection('scores')
      .orderBy('score', 'desc')
      .limit(limit)
      .get();

    return snap.docs.map((d) => {
      const data = d.data() as any;
      return { userId: data.userId, score: data.score ?? 0 };
    });
  }
}

export const firestoreService = new FirestoreService();
