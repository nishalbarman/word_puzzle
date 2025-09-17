// src/services/game/levelGenerator.ts - Word Connect & Crossword Level Generator

import {
  Clue,
  Connection,
  CrosswordLevel,
  Difficulty,
  GameGrid,
  GameMode,
  GridCell,
  WordConnectLevel,
} from "@/types";
import { wordDatabase } from "./wordDatabase";

interface WordPlacement {
  word: string;
  startX: number;
  startY: number;
  direction: "horizontal" | "vertical";
  intersections: Array<{
    x: number;
    y: number;
    letter: string;
    wordIndex: number;
  }>;
}

class LevelGenerator {
  // Generate Word Connect Level
  generateWordConnectLevel(
    levelNumber: number,
    difficulty: Difficulty,
    category?: string
  ): WordConnectLevel {
    const gridSize = this.getGridSizeForDifficulty(difficulty);
    const targetWordCount = this.getTargetWordCount(difficulty);

    // 1) Fetch full WordEntry[]
    const rawEntries = wordDatabase.getWordsForLevel(
      targetWordCount,
      difficulty,
      category
    );

    // 2) Build a lightweight view for cap selection
    const rawWordsLite = rawEntries.map((e) => ({ word: e.word }));

    let maxPoolSize = 8;
    if (difficulty === Difficulty.EASY) {
      maxPoolSize = 4;
    } else if (difficulty === Difficulty.MEDIUM) {
      maxPoolSize = 6;
    } else if (difficulty === Difficulty.HARD) {
      maxPoolSize = 8;
    } else if (difficulty === Difficulty.EXPERT) {
      maxPoolSize = 9;
    }

    let chosenEntries: typeof rawEntries = rawEntries; // WordEntry[]
    let chosenWordsLite: Array<{ word: string }> = rawWordsLite; // {word}[]

    if (maxPoolSize) {
      const picked = this.pickWordsUnderLetterCap(
        rawWordsLite,
        targetWordCount,
        maxPoolSize
      );
      if (picked.chosen.length) {
        // map back to WordEntry[] using word match
        const pickedSet = new Set(
          picked.chosen.map((w) => w.word.toUpperCase())
        );
        chosenEntries = rawEntries.filter((e) =>
          pickedSet.has(e.word.toUpperCase())
        );
        chosenWordsLite = picked.chosen;
      }
    }

    // 4) Build capped pool from chosen words
    const letterPool = this.generateLetterPool(chosenWordsLite, maxPoolSize);

    // 5) Generate grid with chosen words
    const { grid, connections } = this.generateWordConnectGrid(
      chosenWordsLite,
      gridSize
    );

    // 6) Bonus words using chosenEntries (preserves metadata)
    const bonusWords = wordDatabase.getBonusWords(chosenEntries, 3);

    return {
      id: `word_connect_${levelNumber}`,
      mode: GameMode.WORD_CONNECT,
      difficulty,
      levelNumber,
      category,
      targetScore: this.calculateTargetScore(chosenEntries, difficulty),
      words: chosenEntries.map((e) => e.word),
      grid,
      hints: this.generateHints(chosenEntries),
      letterPool,
      connections,
      bonusWords: bonusWords.map((b) => b.word),
    };
  }

  // Generate Crossword Level using algorithm from research[59]
  generateCrosswordLevel(
    levelNumber: number,
    difficulty: Difficulty,
    category?: string
  ): CrosswordLevel {
    const gridSize = this.getCrosswordGridSize(difficulty);
    const targetWordCount = this.getCrosswordWordCount(difficulty);

    // Get words with clues
    const wordsWithClues = wordDatabase.getWordsWithClues(
      targetWordCount,
      difficulty,
      category
    );

    // Generate crossword using iterative placement algorithm[59]
    const { grid, placements } = this.generateCrosswordGrid(
      wordsWithClues,
      gridSize
    );
    const solution = this.createSolutionMatrix(grid);

    // Generate clues from placements
    const { across, down } = this.generateCluesFromPlacements(
      placements,
      wordsWithClues
    );

    return {
      id: `crossword_${levelNumber}`,
      mode: GameMode.CROSSWORD,
      difficulty,
      levelNumber,
      category,
      targetScore: this.calculateTargetScore(wordsWithClues, difficulty),
      words: wordsWithClues.map((w) => w.word),
      grid,
      hints: this.generateHints(wordsWithClues),
      clues: { across, down },
      solution,
    };
  }

  // Word Connect Grid Generation
  private generateWordConnectGrid(
    words: Array<{ word: string }>,
    gridSize: number
  ): {
    grid: GameGrid;
    connections: Connection[];
  } {
    const grid: GameGrid = {
      rows: gridSize,
      cols: gridSize,
      cells: Array(gridSize)
        .fill(null)
        .map((_, row) =>
          Array(gridSize)
            .fill(null)
            .map(
              (_, col) =>
                ({
                  x: col,
                  y: row,
                  isBlocked: false,
                } as GridCell)
            )
        ),
    };

    const connections: Connection[] = [];
    const usedPositions = new Set<string>();

    words.forEach((wordObj, index) => {
      const word = wordObj.word.toUpperCase();
      let placed = false;
      let attempts = 0;
      const maxAttempts = 50;

      while (!placed && attempts < maxAttempts) {
        attempts++;

        // Random placement strategy
        const direction = Math.random() > 0.5 ? "horizontal" : "vertical";
        const startX = Math.floor(
          Math.random() *
            (gridSize - (direction === "horizontal" ? word.length : 1))
        );
        const startY = Math.floor(
          Math.random() *
            (gridSize - (direction === "vertical" ? word.length : 1))
        );

        // Check if placement is valid
        if (
          this.canPlaceWord(
            grid,
            word,
            startX,
            startY,
            direction,
            usedPositions
          )
        ) {
          this.placeWordInGrid(
            grid,
            word,
            startX,
            startY,
            direction,
            `word_${index}`
          );

          connections.push({
            startCell: { x: startX, y: startY },
            endCell:
              direction === "horizontal"
                ? { x: startX + word.length - 1, y: startY }
                : { x: startX, y: startY + word.length - 1 },
            word,
            direction,
          });

          // Mark positions as used
          for (let i = 0; i < word.length; i++) {
            const x = direction === "horizontal" ? startX + i : startX;
            const y = direction === "vertical" ? startY + i : startY;
            usedPositions.add(`${x},${y}`);
          }

          placed = true;
        }
      }
    });

    return { grid, connections };
  }

  // Crossword Grid Generation using improved algorithm[59]
  private generateCrosswordGrid(
    wordsWithClues: Array<{ word: string; clue: string }>,
    gridSize: number
  ): {
    grid: GameGrid;
    placements: WordPlacement[];
  } {
    const grid: GameGrid = {
      rows: gridSize,
      cols: gridSize,
      cells: Array(gridSize)
        .fill(null)
        .map((_, row) =>
          Array(gridSize)
            .fill(null)
            .map(
              (_, col) =>
                ({
                  x: col,
                  y: row,
                  isBlocked: true, // Start with all blocked, open as we place words
                } as GridCell)
            )
        ),
    };

    const placements: WordPlacement[] = [];
    const words = wordsWithClues.map((w) => w.word.toUpperCase());

    // Shuffle words for better randomization[59]
    const shuffledWords = [...words].sort(() => Math.random() - 0.5);

    // Place first word horizontally in center
    if (shuffledWords.length > 0) {
      const firstWord = shuffledWords[0];
      const startX = Math.floor((gridSize - firstWord.length) / 2);
      const startY = Math.floor(gridSize / 2);

      const placement = this.placeWordInCrossword(
        grid,
        firstWord,
        startX,
        startY,
        "horizontal",
        0
      );
      if (placement) {
        placements.push(placement);
      }
    }

    // Place remaining words using iterative placement with scoring[59]
    for (let i = 1; i < shuffledWords.length; i++) {
      const word = shuffledWords[i];
      const bestPlacement = this.findBestCrosswordPlacement(
        grid,
        word,
        placements,
        i
      );

      if (bestPlacement) {
        const placement = this.placeWordInCrossword(
          grid,
          word,
          bestPlacement.startX,
          bestPlacement.startY,
          bestPlacement.direction,
          i
        );
        if (placement) {
          placements.push(placement);
        }
      }
    }

    return { grid, placements };
  }

  // Find best placement using scoring algorithm[59]
  private findBestCrosswordPlacement(
    grid: GameGrid,
    word: string,
    existingPlacements: WordPlacement[],
    wordIndex: number
  ): {
    startX: number;
    startY: number;
    direction: "horizontal" | "vertical";
  } | null {
    const candidates: Array<{
      startX: number;
      startY: number;
      direction: "horizontal" | "vertical";
      score: number;
    }> = [];

    // Find all possible intersections with existing words
    existingPlacements.forEach((placement) => {
      const placedWord = placement.word;

      // Check intersections for each letter
      for (let i = 0; i < word.length; i++) {
        for (let j = 0; j < placedWord.length; j++) {
          if (word[i] === placedWord[j]) {
            // Calculate positions for perpendicular placement
            const perpDirection =
              placement.direction === "horizontal" ? "vertical" : "horizontal";

            let newStartX: number, newStartY: number;

            if (placement.direction === "horizontal") {
              newStartX = placement.startX + j;
              newStartY = placement.startY - i;
            } else {
              newStartX = placement.startX - i;
              newStartY = placement.startY + j;
            }

            // Check if this placement is valid
            if (
              this.canPlaceCrosswordWord(
                grid,
                word,
                newStartX,
                newStartY,
                perpDirection
              )
            ) {
              const score = this.scoreCrosswordPlacement(
                grid,
                word,
                newStartX,
                newStartY,
                perpDirection
              );
              candidates.push({
                startX: newStartX,
                startY: newStartY,
                direction: perpDirection,
                score,
              });
            }
          }
        }
      }
    });

    // Return best scoring placement
    if (candidates.length === 0) return null;

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }

  // Score crossword placement based on compactness and intersections[59]
  private scoreCrosswordPlacement(
    grid: GameGrid,
    word: string,
    startX: number,
    startY: number,
    direction: "horizontal" | "vertical"
  ): number {
    let score = 0;

    // Base score for word length
    score += word.length * 10;

    // Bonus for intersections
    for (let i = 0; i < word.length; i++) {
      const x = direction === "horizontal" ? startX + i : startX;
      const y = direction === "vertical" ? startY + i : startY;

      if (x >= 0 && x < grid.cols && y >= 0 && y < grid.rows) {
        const cell = grid.cells[y][x];
        if (cell.letter && cell.letter === word[i]) {
          score += 50; // Intersection bonus
        }
      }
    }

    // Penalty for being far from center (promotes compactness)[59]
    const centerX = Math.floor(grid.cols / 2);
    const centerY = Math.floor(grid.rows / 2);
    const distance = Math.abs(startX - centerX) + Math.abs(startY - centerY);
    score -= distance * 2;

    return score;
  }

  // Helper methods
  private getGridSizeForDifficulty(difficulty: Difficulty): number {
    switch (difficulty) {
      case Difficulty.EASY:
        return 4;
      case Difficulty.MEDIUM:
        return 6;
      case Difficulty.HARD:
        return 12;
      case Difficulty.EXPERT:
        return 15;
      default:
        return 10;
    }
  }

  private getCrosswordGridSize(difficulty: Difficulty): number {
    switch (difficulty) {
      case Difficulty.EASY:
        return 10;
      case Difficulty.MEDIUM:
        return 13;
      case Difficulty.HARD:
        return 15;
      case Difficulty.EXPERT:
        return 17;
      default:
        return 13;
    }
  }

  private getTargetWordCount(difficulty: Difficulty): number {
    switch (difficulty) {
      case Difficulty.EASY:
        return 6;
      case Difficulty.MEDIUM:
        return 8;
      case Difficulty.HARD:
        return 12;
      case Difficulty.EXPERT:
        return 15;
      default:
        return 8;
    }
  }

  private getCrosswordWordCount(difficulty: Difficulty): number {
    switch (difficulty) {
      case Difficulty.EASY:
        return 8;
      case Difficulty.MEDIUM:
        return 12;
      case Difficulty.HARD:
        return 18;
      case Difficulty.EXPERT:
        return 25;
      default:
        return 12;
    }
  }

  private generateLetterPool(
    words: Array<{ word: string }>,
    cap?: number
  ): string[] {
    const set = new Set<string>();
    words.forEach((w) =>
      w.word
        .toUpperCase()
        .split("")
        .forEach((c) => set.add(c))
    );

    // If a cap is provided, ensure we do not exceed it
    if (cap && set.size > cap) {
      // Keep top-frequency letters within the selected words
      const freq: Record<string, number> = {};
      words.forEach((w) =>
        w.word
          .toUpperCase()
          .split("")
          .forEach((c) => (freq[c] = (freq[c] || 0) + 1))
      );
      const top = Object.keys(freq)
        .sort((a, b) => freq[b] - freq[a])
        .slice(0, cap);
      return top.sort(() => Math.random() - 0.5);
    }

    const arr = Array.from(set);

    // Add at most 1–2 fillers only if there is space and no cap overflow
    if (!cap || arr.length < cap) {
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
      const maxAdd = cap ? Math.min(2, cap - arr.length) : 2;
      while (arr.length < (cap ?? arr.length + maxAdd)) {
        const pick = alphabet[Math.floor(Math.random() * alphabet.length)];
        if (!arr.includes(pick)) arr.push(pick);
        if (!cap && arr.length >= set.size + maxAdd) break;
      }
    }

    const trimmed = cap ? arr.slice(0, cap) : arr;
    return trimmed.sort(() => Math.random() - 0.5);
  }

  private calculateTargetScore(
    words: Array<{ word: string }>,
    difficulty: Difficulty
  ): number {
    const baseScore = words.reduce(
      (sum, wordObj) => sum + wordObj.word.length * 10,
      0
    );
    const difficultyMultiplier = {
      [Difficulty.EASY]: 1.0,
      [Difficulty.MEDIUM]: 1.2,
      [Difficulty.HARD]: 1.5,
      [Difficulty.EXPERT]: 2.0,
    }[difficulty];

    return Math.floor(baseScore * difficultyMultiplier);
  }

  private generateHints(words: Array<{ word: string }>): any[] {
    // Generate basic hints - can be expanded
    return [
      {
        id: "reveal_letter",
        type: "reveal_letter",
        cost: 10,
        description: "Reveal a letter",
      },
      {
        id: "shuffle_letters",
        type: "shuffle_letters",
        cost: 5,
        description: "Shuffle letter pool",
      },
      {
        id: "highlight_category",
        type: "highlight_category",
        cost: 15,
        description: "Highlight category",
      },
    ];
  }

  // Additional helper methods for grid operations
  private canPlaceWord(
    grid: GameGrid,
    word: string,
    startX: number,
    startY: number,
    direction: "horizontal" | "vertical",
    usedPositions: Set<string>
  ): boolean {
    // Implementation for checking word placement validity
    for (let i = 0; i < word.length; i++) {
      const x = direction === "horizontal" ? startX + i : startX;
      const y = direction === "vertical" ? startY + i : startY;

      if (x < 0 || x >= grid.cols || y < 0 || y >= grid.rows) {
        return false;
      }

      if (usedPositions.has(`${x},${y}`)) {
        return false;
      }
    }

    return true;
  }

  private placeWordInGrid(
    grid: GameGrid,
    word: string,
    startX: number,
    startY: number,
    direction: "horizontal" | "vertical",
    wordId: string
  ): void {
    for (let i = 0; i < word.length; i++) {
      const x = direction === "horizontal" ? startX + i : startX;
      const y = direction === "vertical" ? startY + i : startY;

      grid.cells[y][x].letter = word[i];
      grid.cells[y][x].wordIds = grid.cells[y][x].wordIds || [];
      grid.cells[y][x].wordIds!.push(wordId);
    }
  }

  // ... Additional helper methods for crossword operations
  private canPlaceCrosswordWord(
    grid: GameGrid,
    word: string,
    startX: number,
    startY: number,
    direction: "horizontal" | "vertical"
  ): boolean {
    // Check bounds
    const endX = direction === "horizontal" ? startX + word.length - 1 : startX;
    const endY = direction === "vertical" ? startY + word.length - 1 : startY;

    if (startX < 0 || startY < 0 || endX >= grid.cols || endY >= grid.rows) {
      return false;
    }

    // Check each cell
    for (let i = 0; i < word.length; i++) {
      const x = direction === "horizontal" ? startX + i : startX;
      const y = direction === "vertical" ? startY + i : startY;
      const cell = grid.cells[y][x];

      // Cell must be empty or contain the same letter
      if (cell.letter && cell.letter !== word[i]) {
        return false;
      }
    }

    return true;
  }

  private placeWordInCrossword(
    grid: GameGrid,
    word: string,
    startX: number,
    startY: number,
    direction: "horizontal" | "vertical",
    wordIndex: number
  ): WordPlacement | null {
    const intersections: Array<{
      x: number;
      y: number;
      letter: string;
      wordIndex: number;
    }> = [];

    for (let i = 0; i < word.length; i++) {
      const x = direction === "horizontal" ? startX + i : startX;
      const y = direction === "vertical" ? startY + i : startY;
      const cell = grid.cells[y][x];

      if (cell.letter && cell.letter === word[i]) {
        intersections.push({ x, y, letter: word[i], wordIndex });
      }

      cell.letter = word[i];
      cell.isBlocked = false;
      cell.wordIds = cell.wordIds || [];
      cell.wordIds.push(`word_${wordIndex}`);
    }

    return {
      word,
      startX,
      startY,
      direction,
      intersections,
    };
  }

  private createSolutionMatrix(grid: GameGrid): string[][] {
    return grid.cells.map((row) => row.map((cell) => cell.letter || ""));
  }

  private generateCluesFromPlacements(
    placements: WordPlacement[],
    wordsWithClues: Array<{ word: string; clue: string }>
  ): {
    across: Clue[];
    down: Clue[];
  } {
    const across: Clue[] = [];
    const down: Clue[] = [];
    let acrossNumber = 1;
    let downNumber = 1;

    // Sort placements by position for consistent numbering
    const sortedPlacements = [...placements].sort((a, b) => {
      if (a.startY !== b.startY) return a.startY - b.startY;
      return a.startX - b.startX;
    });

    sortedPlacements.forEach((placement) => {
      const wordData = wordsWithClues.find(
        (w) => w.word.toUpperCase() === placement.word
      );
      if (!wordData) return;

      const clue: Clue = {
        id: `${placement.direction}_${placement.startX}_${placement.startY}`,
        number:
          placement.direction === "horizontal" ? acrossNumber++ : downNumber++,
        text: wordData.clue,
        answer: placement.word,
        startPosition: { x: placement.startX, y: placement.startY },
        direction: placement.direction === "horizontal" ? "across" : "down",
        length: placement.word.length,
      };

      if (placement.direction === "horizontal") {
        across.push(clue);
      } else {
        down.push(clue);
      }
    });

    return { across, down };
  }

  // Picks words so that the union of unique letters stays <= maxPoolSize (greedy + frequency-aware)
  private pickWordsUnderLetterCap(
    inputs: Array<{ word: string }>,
    desiredCount: number,
    maxPoolSize: number
  ): { chosen: Array<{ word: string }>; poolSet: Set<string> } {
    const normalized = inputs
      .map((w) => ({ word: w.word.toUpperCase() }))
      .filter((w) => /^[A-Z]+$/.test(w.word));

    // Frequency of letters across all candidate words to prefer common letters
    const freq: Record<string, number> = {};
    normalized.forEach(({ word }) =>
      word.split("").forEach((c) => (freq[c] = (freq[c] || 0) + 1))
    );

    // Prefer shorter words and those using frequent letters
    normalized.sort((a, b) => {
      if (a.word.length !== b.word.length) return a.word.length - b.word.length;
      const sa = a.word.split("").reduce((s, c) => s + (freq[c] || 0), 0);
      const sb = b.word.split("").reduce((s, c) => s + (freq[c] || 0), 0);
      return sb - sa;
    });

    const chosen: Array<{ word: string }> = [];
    let poolSet = new Set<string>();

    for (const it of normalized) {
      const next = new Set(poolSet);
      it.word.split("").forEach((c) => next.add(c));
      if (next.size <= maxPoolSize) {
        chosen.push({ word: it.word });
        poolSet = next;
      }
      if (chosen.length >= desiredCount) break;
    }

    // If we didn’t reach desiredCount, try a strict second pass (still under cap)
    if (chosen.length < Math.min(desiredCount, normalized.length)) {
      const strictChosen: Array<{ word: string }> = [];
      let strictSet = new Set<string>();
      for (const it of normalized) {
        const nxt = new Set(strictSet);
        it.word.split("").forEach((c) => nxt.add(c));
        if (nxt.size <= maxPoolSize) {
          strictChosen.push({ word: it.word });
          strictSet = nxt;
        }
        if (strictChosen.length >= Math.min(desiredCount, normalized.length))
          break;
      }
      if (strictChosen.length)
        return { chosen: strictChosen, poolSet: strictSet };
    }

    return { chosen, poolSet };
  }
}

export const levelGenerator = new LevelGenerator();
