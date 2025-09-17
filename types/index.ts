// src/utils/types.ts - Core TypeScript Types for WordPuzzle Master

export interface User {
  id: string;
  email?: string;
  displayName?: string;
  avatar?: string;
  isAnonymous: boolean;
  createdAt: Date;
  lastLoginAt: Date;
}

export interface UserStats {
  totalGamesPlayed: number;
  totalWordsFound: number;
  averageScore: number;
  bestScore: number;
  currentStreak: number;
  longestStreak: number;
  totalHintsUsed: number;
  totalPlayTime: number; // in minutes
  levelsCompleted: {
    wordConnect: number[];
    crossword: number[];
  };
  achievements: Achievement[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: number;
  progress: number;
  maxProgress: number;
}

// Game Types
export enum GameMode {
  WORD_CONNECT = 'word_connect',
  CROSSWORD = 'crossword',
  DAILY_CHALLENGE = 'daily_challenge',
  TIMED_MODE = 'timed_mode',
  MOVES_LIMITED = 'moves_limited',
  ENDLESS = 'endless'
}

export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
  EXPERT = 'expert'
}

export interface GameLevel {
  id: string;
  mode: GameMode;
  difficulty: Difficulty;
  levelNumber: number;
  category?: string;
  targetScore: number;
  timeLimit?: number; // in seconds
  moveLimit?: number;
  words: string[];
  grid: GameGrid;
  hints: Hint[];
  completed?: boolean;
  bestScore?: number;
  stars?: number; // 0-3 stars
}

export interface GameGrid {
  rows: number;
  cols: number;
  cells: GridCell[][];
}

export interface GridCell {
  letter?: string;
  isBlocked?: boolean;
  isHighlighted?: boolean;
  isSelected?: boolean;
  wordIds?: string[]; // Words that pass through this cell
  x: number;
  y: number;
}

export interface WordConnectLevel extends GameLevel {
  letterPool: string[];
  connections: Connection[];
  bonusWords?: string[];
}

export interface CrosswordLevel extends GameLevel {
  clues: {
    across: Clue[];
    down: Clue[];
  };
  solution: string[][];
}

export interface Connection {
  startCell: { x: number; y: number };
  endCell: { x: number; y: number };
  word: string;
  direction: 'horizontal' | 'vertical' | 'diagonal';
}

export interface Clue {
  id: string;
  number: number;
  text: string;
  answer: string;
  startPosition: { x: number; y: number };
  direction: 'across' | 'down';
  length: number;
}

export interface Hint {
  id: string;
  type: HintType;
  cost: number; // in coins
  description: string;
  data?: any; // Specific hint data
}

export enum HintType {
  REVEAL_LETTER = 'reveal_letter',
  REVEAL_WORD = 'reveal_word',
  HIGHLIGHT_CATEGORY = 'highlight_category',
  REMOVE_INCORRECT = 'remove_incorrect',
  SHUFFLE_LETTERS = 'shuffle_letters',
  SHOW_FIRST_LETTER = 'show_first_letter'
}

// Game State
export interface GameState {
  currentLevel: GameLevel | null;
  gameMode: GameMode;
  score: number;
  foundWords: string[];
  currentWord: string;
  selectedCells: GridCell[];
  timeRemaining?: number;
  movesRemaining?: number;
  hintsUsed: number;
  isGamePaused: boolean;
  isGameCompleted: boolean;
  gameStartTime: number;
}

// Store State Interfaces
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface UserState {
  stats: UserStats;
  coins: number;
  gems: number;
  lives: number;
  maxLives: number;
  lastLifeRegenTime: number;
  settings: UserSettings;
}

export interface UserSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticEnabled: boolean;
  notificationsEnabled: boolean;
  theme: 'light' | 'dark' | 'auto';
  language: string;
}

export interface AdsState {
  isRewardedAdLoaded: boolean;
  isInterstitialAdLoaded: boolean;
  adsRemoved: boolean; // Premium purchase
  lastAdShownTime: Date | null;
  adFrequency: number; // levels between ads
}

// API Response Types
export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  avatar?: string;
  score: number;
  level: number;
  rank: number;
  country?: string;
}

export interface DailyChallenge {
  id: string;
  date: string;
  level: GameLevel;
  globalLeaderboard: LeaderboardEntry[];
  personalBest?: number;
  completed: boolean;
  reward: {
    coins: number;
    gems?: number;
    achievement?: string;
  };
}

// Monetization Types
export interface PowerUp {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
  currency: 'coins' | 'gems';
  type: PowerUpType;
  duration?: number; // in seconds for temporary power-ups
}

export enum PowerUpType {
  EXTRA_TIME = 'extra_time',
  EXTRA_MOVES = 'extra_moves',
  LETTER_REVEAL = 'letter_reveal',
  WORD_SHUFFLE = 'word_shuffle',
  BONUS_MULTIPLIER = 'bonus_multiplier',
  FREEZE_TIMER = 'freeze_timer'
}

export interface PurchaseItem {
  id: string;
  name: string;
  description: string;
  price: string;
  currency: 'coins' | 'gems' | 'usd';
  productId: string; // For app store
  type: 'consumable' | 'non_consumable' | 'subscription';
  popular?: boolean;
  bonus?: number; // Extra percentage for coin bundles
}

// Analytics Events
export interface AnalyticsEvent {
  name: string;
  parameters: Record<string, any>;
  timestamp: Date;
}

// Remote Config
export interface RemoteConfigValues {
  adFrequency: number;
  dailyChallengeReward: number;
  hintCosts: Record<HintType, number>;
  lifeRegenTime: number; // minutes
  maxLives: number;
  bonusWordMultiplier: number;
  featureFlags: {
    crosswordMode: boolean;
    dailyChallenges: boolean;
    leaderboards: boolean;
    achievements: boolean;
  };
}

// Error Types
export interface GameError {
  code: string;
  message: string;
  details?: any;
}

export interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
}

// Utility Types
export type LoadingState = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface AsyncThunkConfig {
  state: RootState;
  rejectValue: GameError;
}

// Will be defined in store/index.tsx
export interface RootState {
  auth: AuthState;
  user: UserState;
  game: GameState;
  ads: AdsState;
}