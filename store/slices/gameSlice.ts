// src/store/slices/gameSlice.ts - Game State Management

import { levelGenerator } from "@/services/game/levelGenerator";
import { wordDatabase } from "@/services/game/wordDatabase";
import {
  AsyncThunkConfig,
  GameLevel,
  GameMode,
  GameState,
  GridCell,
  HintType,
} from "@/types";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

// Initial state
const initialState: GameState = {
  currentLevel: null,
  gameMode: GameMode.WORD_CONNECT,
  score: 0,
  foundWords: [],
  currentWord: "",
  selectedCells: [],
  timeRemaining: undefined,
  movesRemaining: undefined,
  hintsUsed: 0,
  isGamePaused: false,
  isGameCompleted: false,
  gameStartTime: Date.now(),
};

function hasBonusWords(
  level: GameLevel
): level is GameLevel & { bonusWords?: string[] } {
  // If WordConnectLevel is a distinct interface, prefer: return level.mode === GameMode.WORD_CONNECT;
  return "bonusWords" in (level as any);
}

// Async thunks
export const loadLevel = createAsyncThunk<
  GameLevel,
  {
    levelNumber: number;
    gameMode: GameMode;
    difficulty?: string;
    category?: string;
  },
  AsyncThunkConfig
>(
  "game/loadLevel",
  async (
    { levelNumber, gameMode, difficulty = "easy", category },
    { rejectWithValue }
  ) => {
    try {
      let level: GameLevel;

      if (gameMode === GameMode.WORD_CONNECT) {
        level = levelGenerator.generateWordConnectLevel(
          levelNumber,
          difficulty as any,
          category
        );
      } else if (gameMode === GameMode.CROSSWORD) {
        level = levelGenerator.generateCrosswordLevel(
          levelNumber,
          difficulty as any,
          category
        );
      } else {
        throw new Error(`Unsupported game mode: ${gameMode}`);
      }

      return level;
    } catch (error: any) {
      return rejectWithValue({
        code: "LEVEL_LOAD_ERROR",
        message: error.message,
      });
    }
  }
);

export const validateWord = createAsyncThunk<
  { word: string; isValid: boolean; isBonus: boolean; points: number },
  string,
  AsyncThunkConfig
>("game/validateWord", async (word, { getState }) => {
  const { game } = getState();
  const currentLevel = game.currentLevel;

  if (!currentLevel) {
    throw new Error("No active level");
  }

  const normalized = word.trim().toUpperCase();

  const isValid = wordDatabase.validateWord(word);
  const isTargetWord = currentLevel.words.includes(word.toUpperCase());
  const isBonusWord =
    hasBonusWords(currentLevel) && Array.isArray(currentLevel.bonusWords)
      ? currentLevel.bonusWords.includes(normalized)
      : false;

  let points = 0;
  if (isValid && (isTargetWord || isBonusWord)) {
    // Base points: word length * 10
    points = word.length * 10;

    // Bonus multiplier for bonus words
    if (isBonusWord) {
      points *= 1.5;
    }

    // Difficulty multiplier
    const difficultyMultiplier =
      {
        easy: 1.0,
        medium: 1.2,
        hard: 1.5,
        expert: 2.0,
      }[currentLevel.difficulty] || 1.0;

    points = Math.floor(points * difficultyMultiplier);
  }

  return {
    word: word.toUpperCase(),
    isValid: isValid && (isTargetWord || isBonusWord || false),
    isBonus: isBonusWord || false,
    points,
  };
});

export const useHint = createAsyncThunk<
  { hintType: HintType; result: any; cost: number },
  HintType,
  AsyncThunkConfig
>("game/useHint", async (hintType, { getState, rejectWithValue }) => {
  try {
    const { game, user } = getState();

    if (!game.currentLevel) {
      throw new Error("No active level");
    }

    // Calculate hint cost based on type
    const hintCosts = {
      [HintType.REVEAL_LETTER]: 10,
      [HintType.REVEAL_WORD]: 25,
      [HintType.HIGHLIGHT_CATEGORY]: 15,
      [HintType.REMOVE_INCORRECT]: 20,
      [HintType.SHUFFLE_LETTERS]: 5,
      [HintType.SHOW_FIRST_LETTER]: 8,
    };

    const cost = hintCosts[hintType] || 10;

    if (user.coins < cost) {
      throw new Error("Insufficient coins");
    }

    let result: any;

    switch (hintType) {
      case HintType.REVEAL_LETTER:
        result = revealRandomLetter(game);
        break;
      case HintType.REVEAL_WORD:
        result = revealRandomWord(game);
        break;
      case HintType.SHUFFLE_LETTERS:
        result = shuffleLetters(game);
        break;
      case HintType.SHOW_FIRST_LETTER:
        result = showFirstLetter(game);
        break;
      default:
        result = { message: "Hint applied" };
    }

    return { hintType, result, cost };
  } catch (error: any) {
    return rejectWithValue({
      code: "HINT_ERROR",
      message: error.message,
    });
  }
});

// Game slice
const gameSlice = createSlice({
  name: "game",
  initialState,
  reducers: {
    // Level management
    startLevel: (state, action: PayloadAction<GameLevel>) => {
      state.currentLevel = action.payload;
      state.score = 0;
      state.foundWords = [];
      state.currentWord = "";
      state.selectedCells = [];
      state.hintsUsed = 0;
      state.isGamePaused = false;
      state.isGameCompleted = false;
      state.gameStartTime = Date.now();

      // Set time and moves based on game mode
      if (action.payload.timeLimit) {
        state.timeRemaining = action.payload.timeLimit;
      }
      if (action.payload.moveLimit) {
        state.movesRemaining = action.payload.moveLimit;
      }
    },

    // Word selection
    selectCell: (state, action: PayloadAction<GridCell>) => {
      const cell = action.payload;
      const isAlreadySelected = state.selectedCells.some(
        (c) => c.x === cell.x && c.y === cell.y
      );

      if (!isAlreadySelected && cell.letter) {
        state.selectedCells.push(cell);
        state.currentWord = state.selectedCells.map((c) => c.letter).join("");
      }
    },

    deselectCell: (state, action: PayloadAction<GridCell>) => {
      const cell = action.payload;
      state.selectedCells = state.selectedCells.filter(
        (c) => !(c.x === cell.x && c.y === cell.y)
      );
      state.currentWord = state.selectedCells.map((c) => c.letter).join("");
    },

    clearSelection: (state) => {
      state.selectedCells = [];
      state.currentWord = "";
    },

    // Game actions
    addScore: (state, action: PayloadAction<number>) => {
      state.score += action.payload;
    },

    foundWord: (
      state,
      action: PayloadAction<{ word: string; points: number; isBonus?: boolean }>
    ) => {
      const { word, points, isBonus = false } = action.payload;

      if (!state.foundWords.includes(word)) {
        state.foundWords.push(word);
        state.score += points;

        // Clear selection after finding word
        state.selectedCells = [];
        state.currentWord = "";

        // Check if level is completed
        if (state.currentLevel) {
          const requiredWords = state.currentLevel.words;
          const allFound = requiredWords.every((w) =>
            state.foundWords.includes(w)
          );

          if (allFound) {
            state.isGameCompleted = true;
          }
        }
      }
    },

    // Timer management
    updateTimer: (state, action: PayloadAction<number>) => {
      if (state.timeRemaining !== undefined) {
        state.timeRemaining = Math.max(0, action.payload);

        if (state.timeRemaining === 0) {
          state.isGameCompleted = true;
        }
      }
    },

    decrementTimer: (state) => {
      if (state.timeRemaining !== undefined && state.timeRemaining > 0) {
        state.timeRemaining -= 1;

        if (state.timeRemaining === 0) {
          state.isGameCompleted = true;
        }
      }
    },

    // Moves management
    useMove: (state) => {
      if (state.movesRemaining !== undefined && state.movesRemaining > 0) {
        state.movesRemaining -= 1;

        if (state.movesRemaining === 0) {
          state.isGameCompleted = true;
        }
      }
    },

    // Game state
    pauseGame: (state) => {
      state.isGamePaused = true;
    },

    resumeGame: (state) => {
      state.isGamePaused = false;
    },

    endGame: (state) => {
      state.isGameCompleted = true;
    },

    resetGame: (state) => {
      if (state.currentLevel) {
        const level = state.currentLevel;
        Object.assign(state, {
          ...initialState,
          currentLevel: level,
          timeRemaining: level.timeLimit,
          movesRemaining: level.moveLimit,
          gameStartTime: Date.now(),
        });
      }
    },

    // Hint management
    incrementHintsUsed: (state) => {
      state.hintsUsed += 1;
    },

    // Grid updates (for hints and animations)
    updateGrid: (
      state,
      action: PayloadAction<{ cells: GridCell[]; type: string }>
    ) => {
      if (state.currentLevel) {
        const { cells, type } = action.payload;

        cells.forEach((updatedCell) => {
          const row = state.currentLevel!.grid.cells[updatedCell.y];
          if (row && row[updatedCell.x]) {
            Object.assign(row[updatedCell.x], updatedCell);
          }
        });
      }
    },

    // Level completion
    completeLevel: (
      state,
      action: PayloadAction<{
        stars: number;
        completionTime: number;
        perfectPlay: boolean;
      }>
    ) => {
      state.isGameCompleted = true;

      if (state.currentLevel) {
        state.currentLevel.completed = true;
        state.currentLevel.bestScore = Math.max(
          state.currentLevel.bestScore || 0,
          state.score
        );
        state.currentLevel.stars = Math.max(
          state.currentLevel.stars || 0,
          action.payload.stars
        );
      }
    },
  },

  extraReducers: (builder) => {
    // Load level
    builder
      .addCase(loadLevel.pending, (state) => {
        state.currentLevel = null;
      })
      .addCase(loadLevel.fulfilled, (state, action) => {
        gameSlice.caseReducers.startLevel(state, {
          payload: action.payload,
          type: "startLevel",
        } as any);
      })
      .addCase(loadLevel.rejected, (state) => {
        state.currentLevel = null;
      });

    // Validate word
    builder.addCase(validateWord.fulfilled, (state, action) => {
      const { word, isValid, isBonus, points } = action.payload;

      if (isValid) {
        gameSlice.caseReducers.foundWord(state, {
          payload: { word, points, isBonus },
          type: "foundWord",
        } as any);
      } else {
        // Clear invalid selection
        gameSlice.caseReducers.clearSelection(state);
      }
    });

    // Use hint
    builder.addCase(useHint.fulfilled, (state, action) => {
      const { hintType, result } = action.payload;
      state.hintsUsed += 1;

      // Apply hint effects based on type
      switch (hintType) {
        case HintType.REVEAL_LETTER:
          if (result.cell && state.currentLevel) {
            const cell =
              state.currentLevel.grid.cells[result.cell.y][result.cell.x];
            cell.isHighlighted = true;
          }
          break;
        case HintType.SHUFFLE_LETTERS:
          // Shuffle effect handled in component
          break;
        // Add other hint effects as needed
      }
    });
  },
});

// Helper functions for hints
function revealRandomLetter(gameState: GameState): any {
  if (!gameState.currentLevel) return null;

  const unrevealedCells: GridCell[] = [];
  const grid = gameState.currentLevel.grid;

  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const cell = grid.cells[y][x];
      if (
        cell.letter &&
        !cell.isHighlighted &&
        !gameState.foundWords.includes(cell.letter)
      ) {
        unrevealedCells.push(cell);
      }
    }
  }

  if (unrevealedCells.length > 0) {
    const randomCell =
      unrevealedCells[Math.floor(Math.random() * unrevealedCells.length)];
    return { cell: randomCell };
  }

  return null;
}

function revealRandomWord(gameState: GameState): any {
  if (!gameState.currentLevel) return null;

  const unfoundWords = gameState.currentLevel.words.filter(
    (word) => !gameState.foundWords.includes(word)
  );

  if (unfoundWords.length > 0) {
    const randomWord =
      unfoundWords[Math.floor(Math.random() * unfoundWords.length)];
    return { word: randomWord };
  }

  return null;
}

function shuffleLetters(gameState: GameState): any {
  // Return instruction to shuffle letter pool
  return { action: "shuffle" };
}

function showFirstLetter(gameState: GameState): any {
  if (!gameState.currentLevel) return null;

  const unfoundWords = gameState.currentLevel.words.filter(
    (word) => !gameState.foundWords.includes(word)
  );

  if (unfoundWords.length > 0) {
    const randomWord =
      unfoundWords[Math.floor(Math.random() * unfoundWords.length)];
    return { letter: randomWord[0], wordHint: randomWord };
  }

  return null;
}

// Calculate game performance
export const calculateGamePerformance = (
  gameState: GameState
): {
  stars: number;
  completionPercentage: number;
  timeBonus: number;
  hintPenalty: number;
} => {
  if (!gameState.currentLevel) {
    return { stars: 0, completionPercentage: 0, timeBonus: 0, hintPenalty: 0 };
  }

  const wordsFound = gameState.foundWords.length;
  const totalWords = gameState.currentLevel.words.length;
  const completionPercentage = (wordsFound / totalWords) * 100;

  // Calculate stars (1-3)
  let stars = 0;
  if (completionPercentage >= 100) stars = 3;
  else if (completionPercentage >= 75) stars = 2;
  else if (completionPercentage >= 50) stars = 1;

  // Time bonus (if applicable)
  let timeBonus = 0;
  if (gameState.currentLevel.timeLimit && gameState.timeRemaining) {
    const timeUsedPercentage =
      ((gameState.currentLevel.timeLimit - gameState.timeRemaining) /
        gameState.currentLevel.timeLimit) *
      100;
    if (timeUsedPercentage < 50) timeBonus = 500;
    else if (timeUsedPercentage < 75) timeBonus = 250;
  }

  // Hint penalty
  const hintPenalty = gameState.hintsUsed * 50;

  return { stars, completionPercentage, timeBonus, hintPenalty };
};

export const {
  startLevel,
  selectCell,
  deselectCell,
  clearSelection,
  addScore,
  foundWord,
  updateTimer,
  decrementTimer,
  useMove,
  pauseGame,
  resumeGame,
  endGame,
  resetGame,
  incrementHintsUsed,
  updateGrid,
  completeLevel,
} = gameSlice.actions;

export default gameSlice;
