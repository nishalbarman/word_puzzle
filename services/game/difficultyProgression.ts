// src/services/game/difficultyProgression.ts - Smart Difficulty Progression System

import { Difficulty, UserStats } from "@/types";

interface LevelProgression {
  levelNumber: number;
  difficulty: Difficulty;
  starsRequired: number;
  category?: string;
  isUnlocked: boolean;
  specialFeature?: string;
}

interface DifficultyConfig {
  wordLengthRange: [number, number];
  vocabularyComplexity: number; // 1-5 scale
  timeLimit?: number;
  hintCost: number;
  gridSize: number;
  targetWordCount: number;
  bonusWordCount: number;
  scoreMultiplier: number;
}

class DifficultyProgressionSystem {
  private difficultyConfigs: Record<Difficulty, DifficultyConfig> = {
    [Difficulty.EASY]: {
      wordLengthRange: [3, 5],
      vocabularyComplexity: 1,
      hintCost: 5,
      gridSize: 6,
      targetWordCount: 4,
      bonusWordCount: 2,
      scoreMultiplier: 1.0,
    },
    [Difficulty.MEDIUM]: {
      wordLengthRange: [4, 7],
      vocabularyComplexity: 2,
      timeLimit: 300, // 5 minutes
      hintCost: 10,
      gridSize: 8,
      targetWordCount: 6,
      bonusWordCount: 3,
      scoreMultiplier: 1.2,
    },
    [Difficulty.HARD]: {
      wordLengthRange: [5, 9],
      vocabularyComplexity: 3,
      timeLimit: 240, // 4 minutes
      hintCost: 15,
      gridSize: 10,
      targetWordCount: 8,
      bonusWordCount: 4,
      scoreMultiplier: 1.5,
    },
    [Difficulty.EXPERT]: {
      wordLengthRange: [6, 12],
      vocabularyComplexity: 4,
      timeLimit: 180, // 3 minutes
      hintCost: 20,
      gridSize: 12,
      targetWordCount: 10,
      bonusWordCount: 5,
      scoreMultiplier: 2.0,
    },
  };

  // Generate level progression based on research[91][93]
  generateLevelProgression(maxLevels: number = 100): LevelProgression[] {
    const progression: LevelProgression[] = [];

    for (let level = 1; level <= maxLevels; level++) {
      const difficulty = this.getDifficultyForLevel(level);
      const starsRequired = this.getStarsRequiredForLevel(level);
      const category = this.getCategoryForLevel(level);
      const specialFeature = this.getSpecialFeatureForLevel(level);

      progression.push({
        levelNumber: level,
        difficulty,
        starsRequired,
        category,
        specialFeature,
        isUnlocked: level === 1, // Only first level unlocked by default
      });
    }

    return progression;
  }

  // Adaptive difficulty based on player performance[93][100]
  calculateAdaptiveDifficulty(
    userStats: UserStats,
    baseLevel: number
  ): { difficulty: Difficulty; adjustments: any } {
    const performance = this.analyzePlayerPerformance(userStats);
    let targetDifficulty = this.getDifficultyForLevel(baseLevel);
    const adjustments: any = {};

    // Performance-based adjustments
    if (performance.averageStars >= 2.5 && performance.hintUsageRate < 0.3) {
      // Player is performing well, increase challenge
      targetDifficulty = this.increaseDifficulty(targetDifficulty);
      adjustments.reason = "high_performance";
      adjustments.bonusPoints = true;
    } else if (
      performance.averageStars < 1.5 ||
      performance.hintUsageRate > 0.7
    ) {
      // Player is struggling, provide assistance
      targetDifficulty = this.decreaseDifficulty(targetDifficulty);
      adjustments.reason = "assistance_needed";
      adjustments.extraHints = true;
      adjustments.bonusTime = 60; // Extra minute
    }

    // Streak-based adjustments
    if (userStats.currentStreak >= 5) {
      adjustments.streakBonus = true;
      adjustments.coinMultiplier = 1.5;
    }

    return { difficulty: targetDifficulty, adjustments };
  }

  // Dynamic level unlocking system[91]
  updateLevelUnlocks(
    progression: LevelProgression[],
    userStats: UserStats
  ): LevelProgression[] {
    const totalStars = this.calculateTotalStars(userStats);

    return progression.map((level) => ({
      ...level,
      isUnlocked: totalStars >= level.starsRequired,
    }));
  }

  // Get difficulty configuration
  getDifficultyConfig(difficulty: Difficulty): DifficultyConfig {
    return this.difficultyConfigs[difficulty];
  }

  // Check if player should unlock bonus content
  checkBonusUnlocks(userStats: UserStats): string[] {
    const bonuses: string[] = [];

    // Daily challenges unlock after 10 levels
    const totalLevels =
      userStats.levelsCompleted.wordConnect.length +
      userStats.levelsCompleted.crossword.length;

    if (totalLevels >= 10) {
      bonuses.push("daily_challenges");
    }

    // Timed mode unlocks after 20 levels with good performance
    if (totalLevels >= 20 && userStats.averageScore >= 1000) {
      bonuses.push("timed_mode");
    }

    // Expert mode unlocks after 50 levels
    if (totalLevels >= 50) {
      bonuses.push("expert_mode");
    }

    // Crossword mode unlocks after 15 word connect levels
    if (userStats.levelsCompleted.wordConnect.length >= 15) {
      bonuses.push("crossword_mode");
    }

    return bonuses;
  }

  // Generate personalized level recommendations
  getRecommendedLevels(
    userStats: UserStats,
    progression: LevelProgression[]
  ): LevelProgression[] {
    const unlockedLevels = progression.filter((l) => l.isUnlocked);
    const performance = this.analyzePlayerPerformance(userStats);

    // Recommend based on player preferences and performance
    let recommended = unlockedLevels.filter((level) => {
      // Prefer levels matching recent performance
      if (performance.preferredDifficulty === level.difficulty) return true;

      // Include variety
      if (Math.random() < 0.3) return true;

      return false;
    });

    // Always include next sequential level
    const nextLevel = unlockedLevels.find(
      (l) => !userStats.levelsCompleted.wordConnect.includes(l.levelNumber)
    );
    if (nextLevel) {
      recommended.unshift(nextLevel);
    }

    return recommended.slice(0, 6); // Return top 6 recommendations
  }

  // Achievement-based progression bonuses
  getAchievementBonuses(userStats: UserStats): any {
    const bonuses: any = {};

    // Perfectionist bonus
    if (userStats.totalHintsUsed === 0 && userStats.totalGamesPlayed >= 10) {
      bonuses.perfectionist = {
        coinMultiplier: 1.3,
        starBonus: 1,
        description: "No hints used in 10 games!",
      };
    }

    // Speed demon bonus
    if (userStats.bestScore >= 5000) {
      bonuses.speedDemon = {
        unlockFeature: "time_attack_mode",
        description: "Unlocked Time Attack Mode!",
      };
    }

    // Word master bonus
    if (userStats.totalWordsFound >= 500) {
      bonuses.wordMaster = {
        hintDiscount: 0.5,
        description: "50% off all hints!",
      };
    }

    return bonuses;
  }

  private getDifficultyForLevel(level: number): Difficulty {
    // Progressive difficulty curve
    if (level <= 10) return Difficulty.EASY;
    if (level <= 25) return Difficulty.MEDIUM;
    if (level <= 50) return Difficulty.HARD;
    return Difficulty.EXPERT;
  }

  private getStarsRequiredForLevel(level: number): number {
    // Research-based progressive unlocking[91]
    if (level <= 5) return 0; // Tutorial levels
    if (level <= 15) return Math.floor((level - 5) * 1.5);
    if (level <= 30) return Math.floor((level - 15) * 2) + 15;
    if (level <= 50) return Math.floor((level - 30) * 2.5) + 45;
    return Math.floor((level - 50) * 3) + 95;
  }

  private getCategoryForLevel(level: number): string | undefined {
    const categories = [
      "animals",
      "food",
      "nature",
      "objects",
      "places",
      "science",
    ];
    const categoryRotation = Math.floor((level - 1) / 5) % categories.length;

    // Introduce categories gradually
    if (level <= 5) return "animals"; // Start with familiar category
    if (level <= 10) return level % 2 === 0 ? "animals" : "food";

    return categories[categoryRotation];
  }

  private getSpecialFeatureForLevel(level: number): string | undefined {
    // Introduce special features at key milestones
    if (level === 5) return "first_bonus_words";
    if (level === 10) return "time_challenge";
    if (level === 15) return "crossword_preview";
    if (level === 20) return "daily_challenge_unlock";
    if (level === 25) return "power_ups_unlock";
    if (level % 10 === 0 && level >= 30) return "boss_level";

    return undefined;
  }

  private analyzePlayerPerformance(userStats: UserStats): {
    averageStars: number;
    hintUsageRate: number;
    preferredDifficulty: Difficulty;
    completionRate: number;
  } {
    const totalLevels = userStats.levelsCompleted.wordConnect.length;

    // Estimate average stars (in real app, this would be tracked per level)
    const averageStars =
      userStats.averageScore >= 2000
        ? 2.5
        : userStats.averageScore >= 1000
        ? 2.0
        : 1.5;

    const hintUsageRate =
      totalLevels > 0
        ? userStats.totalHintsUsed / userStats.totalGamesPlayed
        : 0;

    // Determine preferred difficulty based on performance
    let preferredDifficulty = Difficulty.EASY;
    if (averageStars >= 2.5 && hintUsageRate < 0.3) {
      preferredDifficulty = Difficulty.HARD;
    } else if (averageStars >= 2.0 && hintUsageRate < 0.5) {
      preferredDifficulty = Difficulty.MEDIUM;
    }

    const completionRate =
      userStats.totalGamesPlayed > 0
        ? totalLevels / userStats.totalGamesPlayed
        : 0;

    return {
      averageStars,
      hintUsageRate,
      preferredDifficulty,
      completionRate,
    };
  }

  private calculateTotalStars(userStats: UserStats): number {
    // Estimate total stars earned (in real app, track per level)
    const totalLevels =
      userStats.levelsCompleted.wordConnect.length +
      userStats.levelsCompleted.crossword.length;

    // Assume average of 2 stars per completed level
    return totalLevels * 2;
  }

  private increaseDifficulty(current: Difficulty): Difficulty {
    switch (current) {
      case Difficulty.EASY:
        return Difficulty.MEDIUM;
      case Difficulty.MEDIUM:
        return Difficulty.HARD;
      case Difficulty.HARD:
        return Difficulty.EXPERT;
      case Difficulty.EXPERT:
        return Difficulty.EXPERT;
      default:
        return current;
    }
  }

  private decreaseDifficulty(current: Difficulty): Difficulty {
    switch (current) {
      case Difficulty.EXPERT:
        return Difficulty.HARD;
      case Difficulty.HARD:
        return Difficulty.MEDIUM;
      case Difficulty.MEDIUM:
        return Difficulty.EASY;
      case Difficulty.EASY:
        return Difficulty.EASY;
      default:
        return current;
    }
  }
}

// Smart level generation with difficulty adaptation
export class SmartLevelGenerator {
  constructor(private progressionSystem: DifficultyProgressionSystem) {}

  generateAdaptiveLevel(levelNumber: number, userStats: UserStats): any {
    const { difficulty, adjustments } =
      this.progressionSystem.calculateAdaptiveDifficulty(
        userStats,
        levelNumber
      );

    const config = this.progressionSystem.getDifficultyConfig(difficulty);

    return {
      levelNumber,
      difficulty,
      config,
      adjustments,
      // Additional adaptive parameters
      adaptiveFeatures: {
        hintCostModifier: adjustments.extraHints ? 0.5 : 1.0,
        timeBonus: adjustments.bonusTime || 0,
        coinMultiplier: adjustments.coinMultiplier || 1.0,
        starBonus: adjustments.bonusPoints ? 1 : 0,
      },
    };
  }
}

export const difficultyProgressionSystem = new DifficultyProgressionSystem();
export const smartLevelGenerator = new SmartLevelGenerator(
  difficultyProgressionSystem
);
