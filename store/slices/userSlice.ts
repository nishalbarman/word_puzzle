// src/store/slices/userSlice.ts - User Data and Progress Management

import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { firestoreService } from "../../services/firebase/firestore";
import {
  Achievement,
  AsyncThunkConfig,
  UserSettings,
  UserState,
  UserStats,
} from "@/types";

// Initial state
const initialState: UserState = {
  stats: {
    totalGamesPlayed: 0,
    totalWordsFound: 0,
    averageScore: 0,
    bestScore: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalHintsUsed: 0,
    totalPlayTime: 0,
    levelsCompleted: {
      wordConnect: [],
      crossword: [],
    },
    achievements: [],
  },
  coins: 100, // Starting coins
  gems: 5, // Starting gems
  lives: 5, // Starting lives
  maxLives: 5,
  lastLifeRegenTime: Date.now(),
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    hapticEnabled: true,
    notificationsEnabled: true,
    theme: "light",
    language: "en",
  },
};

// Async thunks
export const loadUserData = createAsyncThunk<
  Partial<UserState>,
  string,
  AsyncThunkConfig
>("user/loadData", async (userId, { rejectWithValue }) => {
  try {
    const userData = await firestoreService.getUserData(userId);
    return userData;
  } catch (error: any) {
    return rejectWithValue({
      code: "USER_DATA_LOAD_ERROR",
      message: error.message,
    });
  }
});

export const saveUserProgress = createAsyncThunk<
  void,
  {
    userId: string;
    levelId: string;
    score: number;
    stars: number;
    gameMode: string;
  },
  AsyncThunkConfig
>(
  "user/saveProgress",
  async (
    { userId, levelId, score, stars, gameMode },
    { getState, rejectWithValue }
  ) => {
    try {
      const { user } = getState();
      await firestoreService.saveGameProgress(userId, {
        levelId,
        score,
        stars,
        gameMode,
        completedAt: Date.now(),
        stats: user.stats,
      });
    } catch (error: any) {
      return rejectWithValue({
        code: "SAVE_PROGRESS_ERROR",
        message: error.message,
      });
    }
  }
);

export const syncUserData = createAsyncThunk<void, string, AsyncThunkConfig>(
  "user/sync",
  async (userId, { getState, rejectWithValue }) => {
    try {
      const { user } = getState();
      await firestoreService.syncUserData(userId, user);
    } catch (error: any) {
      return rejectWithValue({
        code: "SYNC_ERROR",
        message: error.message,
      });
    }
  }
);

export const unlockAchievement = createAsyncThunk<
  Achievement,
  { userId: string; achievementId: string },
  AsyncThunkConfig
>(
  "user/unlockAchievement",
  async ({ userId, achievementId }, { rejectWithValue }) => {
    try {
      const achievement = await firestoreService.unlockAchievement(
        userId,
        achievementId
      );
      return achievement;
    } catch (error: any) {
      return rejectWithValue({
        code: "ACHIEVEMENT_ERROR",
        message: error.message,
      });
    }
  }
);

// User slice
const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    // Resource management
    spendCoins: (state, action: PayloadAction<number>) => {
      state.coins = Math.max(0, state.coins - action.payload);
    },

    earnCoins: (state, action: PayloadAction<number>) => {
      state.coins += action.payload;
    },

    spendGems: (state, action: PayloadAction<number>) => {
      state.gems = Math.max(0, state.gems - action.payload);
    },

    earnGems: (state, action: PayloadAction<number>) => {
      state.gems += action.payload;
    },

    useLives: (state, action: PayloadAction<number>) => {
      state.lives = Math.max(0, state.lives - action.payload);
      state.lastLifeRegenTime = Date.now();
    },

    regenerateLife: (state) => {
      if (state.lives < state.maxLives) {
        state.lives += 1;
        state.lastLifeRegenTime = Date.now();
      }
    },

    // Stats updates
    completeLevel: (
      state,
      action: PayloadAction<{
        levelNumber: number;
        gameMode: "wordConnect" | "crossword";
        score: number;
        wordsFound: number;
        hintsUsed: number;
        playTime: number;
        stars: number;
      }>
    ) => {
      const {
        levelNumber,
        gameMode,
        score,
        wordsFound,
        hintsUsed,
        playTime,
        stars,
      } = action.payload;

      // Update level completion
      if (!state.stats.levelsCompleted[gameMode].includes(levelNumber)) {
        state.stats.levelsCompleted[gameMode].push(levelNumber);
        state.stats.levelsCompleted[gameMode].sort((a, b) => a - b);
      }

      // Update stats
      state.stats.totalGamesPlayed += 1;
      state.stats.totalWordsFound += wordsFound;
      state.stats.totalHintsUsed += hintsUsed;
      state.stats.totalPlayTime += playTime;

      // Update best score
      if (score > state.stats.bestScore) {
        state.stats.bestScore = score;
      }

      // Update average score
      const totalScore =
        state.stats.averageScore * (state.stats.totalGamesPlayed - 1) + score;
      state.stats.averageScore = Math.round(
        totalScore / state.stats.totalGamesPlayed
      );

      // Award coins based on performance
      const coinsEarned = calculateCoinsEarned(score, stars, wordsFound);
      state.coins += coinsEarned;

      // Award gems for perfect games
      if (stars === 3) {
        state.gems += 1;
      }
    },

    updateStreak: (state, action: PayloadAction<{ won: boolean }>) => {
      if (action.payload.won) {
        state.stats.currentStreak += 1;
        if (state.stats.currentStreak > state.stats.longestStreak) {
          state.stats.longestStreak = state.stats.currentStreak;
        }
      } else {
        state.stats.currentStreak = 0;
      }
    },

    // Settings
    updateSettings: (state, action: PayloadAction<Partial<UserSettings>>) => {
      state.settings = { ...state.settings, ...action.payload };
    },

    // Achievements
    addAchievement: (state, action: PayloadAction<Achievement>) => {
      const exists = state.stats.achievements.find(
        (a) => a.id === action.payload.id
      );
      if (!exists) {
        state.stats.achievements.push(action.payload);
      }
    },

    updateAchievementProgress: (
      state,
      action: PayloadAction<{
        achievementId: string;
        progress: number;
      }>
    ) => {
      const achievement = state.stats.achievements.find(
        (a) => a.id === action.payload.achievementId
      );
      if (achievement) {
        achievement.progress = Math.min(
          action.payload.progress,
          achievement.maxProgress
        );
        if (
          achievement.progress >= achievement.maxProgress &&
          !achievement.unlockedAt
        ) {
          achievement.unlockedAt = Date.now();
          // Award achievement rewards
          state.coins += 50;
          state.gems += 2;
        }
      }
    },

    // Power-ups and purchases
    purchaseItem: (
      state,
      action: PayloadAction<{
        itemId: string;
        cost: number;
        currency: "coins" | "gems";
        quantity?: number;
      }>
    ) => {
      const { cost, currency, quantity = 1 } = action.payload;
      const totalCost = cost * quantity;

      if (currency === "coins" && state.coins >= totalCost) {
        state.coins -= totalCost;
        // Handle item delivery (power-ups, etc.)
      } else if (currency === "gems" && state.gems >= totalCost) {
        state.gems -= totalCost;
        // Handle item delivery
      }
    },

    // Daily login bonus
    claimDailyBonus: (
      state,
      action: PayloadAction<{
        coins: number;
        gems?: number;
        day: number;
      }>
    ) => {
      const { coins, gems = 0 } = action.payload;
      state.coins += coins;
      state.gems += gems;
    },

    // Life regeneration
    refillLives: (state) => {
      state.lives = state.maxLives;
      state.lastLifeRegenTime = Date.now();
    },

    // Reset user data (for testing/debug)
    resetUserData: () => initialState,
  },

  extraReducers: (builder) => {
    // Load user data
    builder.addCase(loadUserData.fulfilled, (state, action) => {
      Object.assign(state, action.payload);
    });

    // Unlock achievement
    builder.addCase(unlockAchievement.fulfilled, (state, action) => {
      const exists = state.stats.achievements.find(
        (a) => a.id === action.payload.id
      );
      if (!exists) {
        state.stats.achievements.push(action.payload);
        // Award achievement bonus
        state.coins += 50;
        state.gems += 2;
      }
    });
  },
});

// Helper function to calculate coins earned
function calculateCoinsEarned(
  score: number,
  stars: number,
  wordsFound: number
): number {
  let baseCoins = Math.floor(score / 100); // 1 coin per 100 points

  // Star bonus
  const starBonus = stars * 5;

  // Word bonus
  const wordBonus = wordsFound * 2;

  // Minimum coins
  const minCoins = 3;

  return Math.max(minCoins, baseCoins + starBonus + wordBonus);
}

// Achievement checking functions
export const checkAchievements = (stats: UserStats): string[] => {
  const newAchievements: string[] = [];

  // Define achievement conditions
  const achievements = [
    {
      id: "first_word",
      condition: () => stats.totalWordsFound >= 1,
      name: "First Word",
      description: "Find your first word",
    },
    {
      id: "word_master_100",
      condition: () => stats.totalWordsFound >= 100,
      name: "Word Master",
      description: "Find 100 words",
    },
    {
      id: "perfectionist",
      condition: () =>
        stats.levelsCompleted.wordConnect.length >= 10 &&
        stats.totalHintsUsed === 0,
      name: "Perfectionist",
      description: "Complete 10 levels without using hints",
    },
    {
      id: "speed_demon",
      condition: () => stats.bestScore >= 5000,
      name: "Speed Demon",
      description: "Score 5000 points in a single game",
    },
    {
      id: "streak_master",
      condition: () => stats.longestStreak >= 10,
      name: "Streak Master",
      description: "Win 10 games in a row",
    },
  ];

  achievements.forEach((achievement) => {
    const existingAchievement = stats.achievements.find(
      (a) => a.id === achievement.id
    );
    if (!existingAchievement && achievement.condition()) {
      newAchievements.push(achievement.id);
    }
  });

  return newAchievements;
};

// Star requirements for level unlocking
export const getStarsRequiredForLevel = (levelNumber: number): number => {
  // Progressive star requirements
  if (levelNumber <= 5) return 0; // First 5 levels are free
  if (levelNumber <= 15) return Math.floor((levelNumber - 5) * 1.5); // Levels 6-15
  if (levelNumber <= 30) return Math.floor((levelNumber - 15) * 2) + 15; // Levels 16-30
  return Math.floor((levelNumber - 30) * 2.5) + 45; // Levels 31+
};

// Calculate total stars earned
export const calculateTotalStars = (stats: UserStats): number => {
  // In a real implementation, this would be stored per level
  // For now, estimate 2 stars average per completed level
  return (
    (stats.levelsCompleted.wordConnect.length +
      stats.levelsCompleted.crossword.length) *
    2
  );
};

export const {
  spendCoins,
  earnCoins,
  spendGems,
  earnGems,
  useLives,
  regenerateLife,
  completeLevel,
  updateStreak,
  updateSettings,
  addAchievement,
  updateAchievementProgress,
  purchaseItem,
  claimDailyBonus,
  refillLives,
  resetUserData,
} = userSlice.actions;

export default userSlice;
