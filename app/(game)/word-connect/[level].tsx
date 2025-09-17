import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  BackHandler,
  Dimensions,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Redux
import {
  foundWord,
  loadLevel,
  pauseGame,
  resumeGame,
  validateWord,
} from "@/store/slices/gameSlice";
import {
  earnCoins,
  updateStreak,
  completeLevel as updateUserLevel,
} from "@/store/slices/userSlice";

import { useAppDispatch, useAppSelector } from "@/store/store-index";

import {
  CelebrateOverlay,
  CelebrateOverlayRef,
} from "@/components/game/CelebrateOverlay";

// Components
import { GameCompleteModal } from "@/components/screens/GameCompleteModal";
import { PauseMenu } from "@/components/screens/PauseMenu";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

// Types
import { StarProgress } from "@/components/game/StarProgress";
import { TargetBoard } from "@/components/game/TargetBoard";
import { CircularWordPad } from "@/components/game/WordPad";
import { SkiaTexture } from "@/components/textures/SkiaTexture";
import { GameMode } from "@/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function WordConnectGameScreen() {
  const router = useRouter();
  const { level: levelParam } = useLocalSearchParams();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();

  // Redux state
  const {
    currentLevel,
    score,
    foundWords,
    isGamePaused,
    isGameCompleted,
    timeRemaining,
    hintsUsed,
  } = useAppSelector((state) => state.game);
  const { coins, settings } = useAppSelector((state) => state.user);

  const celebrateRef = React.useRef<CelebrateOverlayRef>(null);

  const targets = React.useMemo(
    () => (currentLevel?.words ?? []).map((w: string) => w.toUpperCase()),
    [currentLevel]
  );
  const thresholds = React.useMemo(() => {
    const total = currentLevel?.targetScore ?? 300;
    return [Math.round(total / 3), Math.round((2 * total) / 3), total];
  }, [currentLevel]);

  // Local state
  const [isLoading, setIsLoading] = useState(true);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [gameStats, setGameStats] = useState({
    stars: 0,
    completionPercentage: 0,
    timeBonus: 0,
    coinsEarned: 0,
  });

  // Audio refs (disabled by default)
  const [backgroundMusic, setBackgroundMusic] = useState<Audio.Sound | null>(
    null
  );
  const [wordFoundSound, setWordFoundSound] = useState<Audio.Sound | null>(
    null
  );
  const [levelCompleteSound, setLevelCompleteSound] =
    useState<Audio.Sound | null>(null);
  const [buttonSound, setButtonSound] = useState<Audio.Sound | null>(null);

  // Derived
  const levelNumber = useMemo(() => {
    const n = parseInt(levelParam as string);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }, [levelParam]);

  /** -------------------------
   *  Effects
   * ------------------------- */

  // Load level
  useEffect(() => {
    const loadGameLevel = async () => {
      try {
        setIsLoading(true);
        await dispatch(
          loadLevel({
            levelNumber,
            gameMode: GameMode.WORD_CONNECT,
            difficulty: "easy",
          }) as any
        ).unwrap();
      } catch (error) {
        console.error("Failed to load level:", error);
        Alert.alert("Error", "Failed to load level. Please try again.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    loadGameLevel();
  }, [levelNumber, dispatch]);

  // Android back button
  useEffect(() => {
    const backAction = () => {
      if (isGamePaused) {
        router.back();
      } else {
        handlePauseGame();
      }
      return true;
    };
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );
    return () => backHandler.remove();
  }, [isGamePaused]);

  // Check for completion
  useEffect(() => {
    if (isGameCompleted && currentLevel) handleGameComplete();
  }, [isGameCompleted, currentLevel]);

  /** -------------------------
   *  Helpers
   * ------------------------- */

  const playSound = useCallback(
    async (sound: Audio.Sound | null) => {
      if (sound && settings.soundEnabled) {
        try {
          await sound.replayAsync();
        } catch (error) {
          console.error("Sound play error:", error);
        }
      }
    },
    [settings.soundEnabled]
  );

  const giveHaptic = (type: Haptics.NotificationFeedbackType) => {
    if (settings.hapticEnabled) {
      Haptics.notificationAsync(type);
    }
  };

  /** -------------------------
   *  Handlers
   * ------------------------- */

  const handleWordFound = async (word: string, points: number) => {
    await playSound(wordFoundSound);
    giveHaptic(Haptics.NotificationFeedbackType.Success);
    dispatch(foundWord({ word, points }));
  };

  const handleWordInvalid = async () => {
    giveHaptic(Haptics.NotificationFeedbackType.Error);
  };

  const handlePauseGame = async () => {
    await playSound(buttonSound);
    dispatch(pauseGame());
    if (backgroundMusic && settings.musicEnabled) {
      await backgroundMusic.pauseAsync();
    }
  };

  const handleResumeGame = async () => {
    await playSound(buttonSound);
    dispatch(resumeGame());
    if (backgroundMusic && settings.musicEnabled) {
      await backgroundMusic.playAsync();
    }
  };

  const handleGameComplete = async () => {
    if (!currentLevel) return;
    await playSound(levelCompleteSound);
    giveHaptic(Haptics.NotificationFeedbackType.Success);

    const wordsFoundCount = foundWords.length;
    const totalWords = currentLevel.words.length;
    const completionPercentage = Math.floor(
      (wordsFoundCount / totalWords) * 100
    );

    let stars =
      completionPercentage >= 100
        ? 3
        : completionPercentage >= 75
        ? 2
        : completionPercentage >= 50
        ? 1
        : 0;
    if (stars > 0 && hintsUsed === 0) stars = Math.min(3, stars + 1);

    let timeBonus = 0;
    if (currentLevel.timeLimit && timeRemaining) {
      const timeUsed = currentLevel.timeLimit - timeRemaining;
      const timePercentage = (timeUsed / currentLevel.timeLimit) * 100;
      if (timePercentage < 50) timeBonus = 500;
      else if (timePercentage < 75) timeBonus = 250;
    }

    const baseCoins = Math.floor(score / 100);
    const starBonus = stars * 10;
    const coinsEarned = Math.max(
      5,
      baseCoins + starBonus + Math.floor(timeBonus / 100)
    );

    dispatch(
      updateUserLevel({
        levelNumber,
        gameMode: "wordConnect",
        score: score + timeBonus,
        wordsFound: wordsFoundCount,
        hintsUsed,
        playTime: currentLevel.timeLimit
          ? currentLevel.timeLimit - (timeRemaining || 0)
          : 300,
        stars,
      })
    );
    dispatch(earnCoins(coinsEarned));
    dispatch(updateStreak({ won: stars > 0 }));

    setGameStats({ stars, completionPercentage, timeBonus, coinsEarned });
    setTimeout(() => setShowCompleteModal(true), 700);
  };

  const handleRestartLevel = async () => {
    await playSound(buttonSound);
    setShowCompleteModal(false);
    dispatch(
      loadLevel({
        levelNumber,
        gameMode: GameMode.WORD_CONNECT,
        difficulty: "easy",
      }) as any
    );
  };

  const handleNextLevel = async () => {
    await playSound(buttonSound);
    router.replace(`/(game)/word-connect/${levelNumber + 1}`);
  };

  const handleBackToLevels = async () => {
    await playSound(buttonSound);
    router.replace("/(game)/word-connect/level-select");
  };

  /** -------------------------
   *  UI
   * ------------------------- */

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner />
        <Text style={styles.loadingText}>Loading Level {levelNumber}...</Text>
      </View>
    );
  }

  if (!currentLevel) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load level</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
        }}>
        <SkiaTexture />
      </View>
      <View>
        {/* Header */}
        {/* <View
          style={[
            styles.header,
            { paddingTop: Math.max(insets.top, 8), paddingHorizontal: 12 },
          ]}>
          <GameHUD
            level={levelNumber}
            score={score}
            lives={5}
            coins={coins}
            onPause={handlePauseGame}
            onHint={() => {}}
          />
          {currentLevel.timeLimit && timeRemaining !== undefined && (
            <View style={styles.timerWrap}>
              <GameTimer
                timeRemaining={timeRemaining}
                totalTime={currentLevel.timeLimit}
                onTimeUp={() =>
                  dispatch(
                    completeLevel({
                      stars: 0,
                      completionTime: 0,
                      perfectPlay: false,
                    })
                  )
                }
              />
            </View>
          )}
        </View> */}

        <View style={{ width: "100%", alignItems: "center" }}>
          <StarProgress score={score} targetScore={currentLevel.targetScore} />
          <TargetBoard
            targets={targets}
            found={foundWords.map((w: string) => w.toUpperCase())}
          />
        </View>

        {/* WordPad at bottom */}
        <View
          style={{
            alignItems: "center",
            justifyContent: "flex-end",
            paddingBottom: insets.bottom > 0 ? insets.bottom + 8 : 16, // Safe area padding
            backgroundColor: "rgba(0,0,0,0.1)",
            width: "auto",
            height: "auto",
          }}>
          <CircularWordPad
            letters={((currentLevel as any).letterPool ?? []).map((c: any) =>
              c.toUpperCase()
            )}
            minLength={3}
            size={56}
            circleDiameter={190}
            disabled={isGamePaused || showCompleteModal}
            onConfirm={async (candidate: string) => {
              try {
                const res = await dispatch(
                  validateWord(candidate) as any
                ).unwrap();
                if (res.isValid) handleWordFound(res.word, res.points);
                else handleWordInvalid();
              } catch {
                handleWordInvalid();
              }
            }}
          />
        </View>

        {/* Pause Overlay */}
        {isGamePaused && (
          <View style={styles.overlay} pointerEvents="box-none">
            <PauseMenu
              onResume={handleResumeGame}
              onRestart={handleRestartLevel}
              onHome={handleBackToLevels}
              currentLevel={levelNumber}
              score={score}
            />
          </View>
        )}

        {/* Completion Overlay */}
        <View style={styles.overlay} pointerEvents="box-none">
          <GameCompleteModal
            visible={showCompleteModal}
            stars={gameStats.stars}
            score={score + gameStats.timeBonus}
            coinsEarned={gameStats.coinsEarned}
            completionPercentage={gameStats.completionPercentage}
            timeBonus={gameStats.timeBonus}
            isNewRecord={score > (currentLevel.bestScore || 0)}
            onRestart={handleRestartLevel}
            onNextLevel={handleNextLevel}
            onHome={handleBackToLevels}
            canAdvance={gameStats.stars > 0}
          />
        </View>
        <CelebrateOverlay ref={celebrateRef} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, position: "relative", backgroundColor: "#f8f9fa" },
  header: {
    zIndex: 2,
    backgroundColor: "transparent",
    paddingBottom: 6,
  },
  timerWrap: { marginTop: 4 },
  body: { flex: 1, zIndex: 1 },
  bodyInner: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  footer: {
    zIndex: 2,
    backgroundColor: "transparent",
    paddingTop: 6,
    minHeight: 84,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 3,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: "#636e72",
    fontFamily: "Nunito-SemiBold",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
  },
  errorText: {
    fontSize: 18,
    color: "#e17055",
    fontFamily: "Nunito-SemiBold",
  },
});
