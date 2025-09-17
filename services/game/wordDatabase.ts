// src/services/game/wordDatabase.ts - Word Database Management

import { Difficulty } from "@/types";
import seedrandom from 'seedrandom';

interface WordEntry {
  word: string;
  definition?: string;
  clue?: string;
  category: string;
  difficulty: Difficulty;
  frequency: number; // How common the word is (1-10)
}

interface CategoryWords {
  [category: string]: WordEntry[];
}

class WordDatabase {
  private words: CategoryWords = {};
  private initialized = false;

  constructor() {
    this.initializeWords();
  }

  private initializeWords() {
    // Basic word set - in production, this would be loaded from a larger database
    const basicWords: WordEntry[] = [
      // Easy words
      {
        word: "CAT",
        clue: "Feline pet",
        category: "animals",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "DOG",
        clue: "Loyal canine companion",
        category: "animals",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "SUN",
        clue: "Bright star in our solar system",
        category: "nature",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "TREE",
        clue: "Tall woody plant",
        category: "nature",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "BOOK",
        clue: "Collection of written pages",
        category: "objects",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "HOUSE",
        clue: "Place where people live",
        category: "objects",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "WATER",
        clue: "Clear liquid essential for life",
        category: "nature",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "APPLE",
        clue: "Red or green fruit",
        category: "food",
        difficulty: Difficulty.EASY,
        frequency: 8,
      },
      {
        word: "BREAD",
        clue: "Baked food made from flour",
        category: "food",
        difficulty: Difficulty.EASY,
        frequency: 8,
      },
      {
        word: "CHAIR",
        clue: "Furniture for sitting",
        category: "objects",
        difficulty: Difficulty.EASY,
        frequency: 8,
      },

      // Medium words
      {
        word: "ELEPHANT",
        clue: "Large gray mammal with trunk",
        category: "animals",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },
      {
        word: "BUTTERFLY",
        clue: "Colorful flying insect",
        category: "animals",
        difficulty: Difficulty.MEDIUM,
        frequency: 6,
      },
      {
        word: "MOUNTAIN",
        clue: "Large natural elevation",
        category: "nature",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },
      {
        word: "OCEAN",
        clue: "Large body of salt water",
        category: "nature",
        difficulty: Difficulty.MEDIUM,
        frequency: 8,
      },
      {
        word: "COMPUTER",
        clue: "Electronic processing device",
        category: "technology",
        difficulty: Difficulty.MEDIUM,
        frequency: 9,
      },
      {
        word: "TELEPHONE",
        clue: "Device for long-distance communication",
        category: "technology",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },
      {
        word: "SANDWICH",
        clue: "Food between two slices of bread",
        category: "food",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },
      {
        word: "LIBRARY",
        clue: "Place with many books",
        category: "places",
        difficulty: Difficulty.MEDIUM,
        frequency: 6,
      },
      {
        word: "GARDEN",
        clue: "Area for growing plants",
        category: "nature",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },
      {
        word: "CAMERA",
        clue: "Device for taking pictures",
        category: "technology",
        difficulty: Difficulty.MEDIUM,
        frequency: 7,
      },

      // Hard words
      {
        word: "RHINOCEROS",
        clue: "Large horned African mammal",
        category: "animals",
        difficulty: Difficulty.HARD,
        frequency: 4,
      },
      {
        word: "ARCHIPELAGO",
        clue: "Group of islands",
        category: "geography",
        difficulty: Difficulty.HARD,
        frequency: 3,
      },
      {
        word: "PHOTOGRAPHY",
        clue: "Art of taking pictures",
        category: "arts",
        difficulty: Difficulty.HARD,
        frequency: 5,
      },
      {
        word: "MOTORCYCLE",
        clue: "Two-wheeled motor vehicle",
        category: "vehicles",
        difficulty: Difficulty.HARD,
        frequency: 6,
      },
      {
        word: "TELESCOPE",
        clue: "Instrument for viewing distant objects",
        category: "science",
        difficulty: Difficulty.HARD,
        frequency: 5,
      },
      {
        word: "MATHEMATICS",
        clue: "Science of numbers and calculations",
        category: "science",
        difficulty: Difficulty.HARD,
        frequency: 6,
      },
      {
        word: "RESTAURANT",
        clue: "Place serving prepared food",
        category: "places",
        difficulty: Difficulty.HARD,
        frequency: 7,
      },
      {
        word: "ADVENTURE",
        clue: "Exciting or dangerous experience",
        category: "abstract",
        difficulty: Difficulty.HARD,
        frequency: 6,
      },
      {
        word: "SYMPHONY",
        clue: "Large-scale orchestral composition",
        category: "arts",
        difficulty: Difficulty.HARD,
        frequency: 4,
      },
      {
        word: "HELICOPTER",
        clue: "Aircraft with rotating blades",
        category: "vehicles",
        difficulty: Difficulty.HARD,
        frequency: 5,
      },

      // Expert words
      {
        word: "CHRYSANTHEMUM",
        clue: "Autumn flowering plant",
        category: "nature",
        difficulty: Difficulty.EXPERT,
        frequency: 2,
      },
      {
        word: "PARALLELOGRAM",
        clue: "Four-sided geometric figure",
        category: "science",
        difficulty: Difficulty.EXPERT,
        frequency: 2,
      },
      {
        word: "ONOMATOPOEIA",
        clue: "Words that imitate sounds",
        category: "language",
        difficulty: Difficulty.EXPERT,
        frequency: 1,
      },
      {
        word: "PHARMACEUTICAL",
        clue: "Related to medicine production",
        category: "science",
        difficulty: Difficulty.EXPERT,
        frequency: 3,
      },
      {
        word: "ENTREPRENEURSHIP",
        clue: "Business venture creation",
        category: "business",
        difficulty: Difficulty.EXPERT,
        frequency: 3,
      },
      {
        word: "METAMORPHOSIS",
        clue: "Transformation process",
        category: "science",
        difficulty: Difficulty.EXPERT,
        frequency: 2,
      },
      {
        word: "PROCRASTINATION",
        clue: "Habit of delaying tasks",
        category: "psychology",
        difficulty: Difficulty.EXPERT,
        frequency: 4,
      },
      {
        word: "SERENDIPITY",
        clue: "Pleasant unexpected discovery",
        category: "abstract",
        difficulty: Difficulty.EXPERT,
        frequency: 2,
      },
      {
        word: "XYLOPHONE",
        clue: "Percussion instrument with wooden bars",
        category: "music",
        difficulty: Difficulty.EXPERT,
        frequency: 3,
      },
      {
        word: "PNEUMONIA",
        clue: "Lung infection disease",
        category: "medicine",
        difficulty: Difficulty.EXPERT,
        frequency: 4,
      },
    ];

    // Organize words by category
    basicWords.forEach((word) => {
      if (!this.words[word.category]) {
        this.words[word.category] = [];
      }
      this.words[word.category].push(word);
    });

    // Add some common 3-letter words for easier levels
    const shortWords: WordEntry[] = [
      {
        word: "THE",
        clue: "Definite article",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "AND",
        clue: "Joining word",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "BUT",
        clue: "However",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "FOR",
        clue: "In favor of",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "NOT",
        clue: "Negation word",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "YOU",
        clue: "Second person pronoun",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 10,
      },
      {
        word: "CAN",
        clue: "Able to",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
      {
        word: "HAD",
        clue: "Past tense of have",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 8,
      },
      {
        word: "HER",
        clue: "Belonging to her",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 8,
      },
      {
        word: "WAS",
        clue: "Past tense of is",
        category: "grammar",
        difficulty: Difficulty.EASY,
        frequency: 9,
      },
    ];

    shortWords.forEach((word) => {
      if (!this.words[word.category]) {
        this.words[word.category] = [];
      }
      this.words[word.category].push(word);
    });

    this.initialized = true;
  }

  getWordsForLevel(
    count: number,
    difficulty: Difficulty,
    category?: string
  ): WordEntry[] {
    if (!this.initialized) {
      this.initializeWords();
    }

    let availableWords: WordEntry[] = [];

    if (category && this.words[category]) {
      availableWords = this.words[category].filter(
        (w) => w.difficulty === difficulty
      );
    } else {
      // Get words from all categories
      availableWords = Object.values(this.words)
        .flat()
        .filter((w) => w.difficulty === difficulty);
    }

    // If not enough words of exact difficulty, include easier words
    if (availableWords.length < count) {
      const easierDifficulties = this.getEasierDifficulties(difficulty);
      for (const easierDiff of easierDifficulties) {
        const easierWords = Object.values(this.words)
          .flat()
          .filter((w) => w.difficulty === easierDiff);
        availableWords.push(...easierWords);

        if (availableWords.length >= count) break;
      }
    }

    // Shuffle and return requested count
    const shuffled = availableWords.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  getWordsWithClues(
    count: number,
    difficulty: Difficulty,
    category?: string
  ): Array<{ word: string; clue: string }> {
    const words = this.getWordsForLevel(count, difficulty, category);
    return words.map((w) => ({
      word: w.word,
      clue: w.clue || `Definition of ${w.word}`,
    }));
  }

  getBonusWords(usedWords: WordEntry[], count: number): WordEntry[] {
    if (!this.initialized) {
      this.initializeWords();
    }

    const usedWordStrings = usedWords.map((w) => w.word.toUpperCase());
    const allWords = Object.values(this.words).flat();

    // Find words that can be made from the same letters
    const availableLetters = new Set<string>();
    usedWords.forEach((w) => {
      w.word
        .toUpperCase()
        .split("")
        .forEach((letter) => availableLetters.add(letter));
    });

    const bonusWords = allWords.filter((word) => {
      if (usedWordStrings.includes(word.word.toUpperCase())) return false;

      // Check if word can be made from available letters
      const wordLetters = word.word.toUpperCase().split("");
      return wordLetters.every((letter) => availableLetters.has(letter));
    });

    return bonusWords.sort(() => Math.random() - 0.5).slice(0, count);
  }

  getWordsByCategory(category: string): WordEntry[] {
    if (!this.initialized) {
      this.initializeWords();
    }

    return this.words[category] || [];
  }

  getAllCategories(): string[] {
    if (!this.initialized) {
      this.initializeWords();
    }

    return Object.keys(this.words);
  }

  searchWords(query: string, maxResults = 20): WordEntry[] {
    if (!this.initialized) {
      this.initializeWords();
    }

    const searchTerm = query.toLowerCase();
    const allWords = Object.values(this.words).flat();

    return allWords
      .filter(
        (word) =>
          word.word.toLowerCase().includes(searchTerm) ||
          word.clue?.toLowerCase().includes(searchTerm) ||
          word.category.toLowerCase().includes(searchTerm)
      )
      .sort((a, b) => {
        // Prioritize exact matches
        if (a.word.toLowerCase() === searchTerm) return -1;
        if (b.word.toLowerCase() === searchTerm) return 1;

        // Then word starts with search term
        if (a.word.toLowerCase().startsWith(searchTerm)) return -1;
        if (b.word.toLowerCase().startsWith(searchTerm)) return 1;

        // Then by frequency
        return b.frequency - a.frequency;
      })
      .slice(0, maxResults);
  }

  getRandomWord(difficulty?: Difficulty, category?: string): WordEntry {
    if (!this.initialized) {
      this.initializeWords();
    }

    let availableWords: WordEntry[] = [];

    if (category && this.words[category]) {
      availableWords = this.words[category];
    } else {
      availableWords = Object.values(this.words).flat();
    }

    if (difficulty) {
      availableWords = availableWords.filter(
        (w) => w.difficulty === difficulty
      );
    }

    const randomIndex = Math.floor(Math.random() * availableWords.length);
    return availableWords[randomIndex];
  }

  addCustomWord(wordEntry: WordEntry): void {
    if (!this.words[wordEntry.category]) {
      this.words[wordEntry.category] = [];
    }

    // Check if word already exists
    const exists = this.words[wordEntry.category].some(
      (w) => w.word.toUpperCase() === wordEntry.word.toUpperCase()
    );

    if (!exists) {
      this.words[wordEntry.category].push(wordEntry);
    }
  }

  private getEasierDifficulties(difficulty: Difficulty): Difficulty[] {
    switch (difficulty) {
      case Difficulty.EXPERT:
        return [Difficulty.HARD, Difficulty.MEDIUM, Difficulty.EASY];
      case Difficulty.HARD:
        return [Difficulty.MEDIUM, Difficulty.EASY];
      case Difficulty.MEDIUM:
        return [Difficulty.EASY];
      case Difficulty.EASY:
      default:
        return [];
    }
  }

  // Utility: deterministic shuffle using provided rng
  shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Get words suitable for daily challenges
  getDailyChallengeWords(date: Date): WordEntry[] {
    // Use date as seed for consistent daily words
    const dateString = date.toDateString();
    const seed = this.stringToSeed(dateString).toString();

    // Create seeded RNG (does not touch Math.random)
    const rng = seedrandom(seed); // rng(): number in [0, 1) deterministically

    const allWords = Object.values(this.words).flat();
    // Deterministic shuffle using Fisher–Yates and rng
    const shuffled = this.shuffleWithRng(allWords, rng);

    // Return mix of difficulties
    return [
      ...shuffled.filter((w) => w.difficulty === Difficulty.EASY).slice(0, 3),
      ...shuffled.filter((w) => w.difficulty === Difficulty.MEDIUM).slice(0, 4),
      ...shuffled.filter((w) => w.difficulty === Difficulty.HARD).slice(0, 2),
      ...shuffled.filter((w) => w.difficulty === Difficulty.EXPERT).slice(0, 1),
    ];
  }

  private stringToSeed(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Validate if a word exists in the database
  validateWord(word: string): boolean {
    if (!this.initialized) {
      this.initializeWords();
    }

    const wordUpper = word.toUpperCase();
    const allWords = Object.values(this.words).flat();

    return allWords.some((w) => w.word.toUpperCase() === wordUpper);
  }

  // Get hint for a specific word
  getWordHint(word: string): string | null {
    if (!this.initialized) {
      this.initializeWords();
    }

    const wordUpper = word.toUpperCase();
    const allWords = Object.values(this.words).flat();
    const found = allWords.find((w) => w.word.toUpperCase() === wordUpper);

    return found?.clue || null;
  }
}

export const wordDatabase = new WordDatabase();
