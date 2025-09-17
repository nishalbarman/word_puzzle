// src/components/game/LetterTile.tsx - Animated Letter Tile Component

import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from "react-native";

// Types
import { GridCell } from "@/types";

interface LetterTileProps {
  cell: GridCell;
  size: number;
  isSelected: boolean;
  isFound: boolean;
  isHighlighted?: boolean;
  onPress: () => void;
  animationDelay?: number;
}

export const LetterTile: React.FC<LetterTileProps> = ({
  cell,
  size,
  isSelected,
  isFound,
  isHighlighted = false,
  onPress,
  animationDelay = 0,
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation with delay
    Animated.sequence([
      Animated.delay(animationDelay),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animationDelay]);

  useEffect(() => {
    if (isSelected) {
      // Selection bounce animation
      Animated.sequence([
        Animated.spring(bounceAnim, {
          toValue: 1.2,
          tension: 300,
          friction: 10,
          useNativeDriver: true,
        }),
        Animated.spring(bounceAnim, {
          toValue: 1.1,
          tension: 300,
          friction: 10,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Return to normal size
      Animated.spring(bounceAnim, {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }).start();
    }
  }, [isSelected]);

  useEffect(() => {
    if (isFound) {
      // Success glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.3,
            duration: 1000,
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      glowAnim.setValue(0);
    }
  }, [isFound]);

  const handlePress = () => {
    if (cell.isBlocked || !cell.letter) return;

    // Quick press animation
    Animated.sequence([
      Animated.spring(bounceAnim, {
        toValue: 0.9,
        tension: 400,
        friction: 10,
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnim, {
        toValue: isSelected ? 1.1 : 1,
        tension: 400,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();

    onPress();
  };

  // Don't render empty or blocked cells
  if (cell.isBlocked || !cell.letter) {
    return (
      <Animated.View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            opacity: 0,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      />
    );
  }

  const getGradientColors = (): [string, string] => {
    type LetterKey =
      | "A"
      | "B"
      | "C"
      | "D"
      | "E"
      | "F"
      | "G"
      | "H"
      | "I"
      | "J"
      | "K"
      | "L"
      | "M"
      | "N"
      | "O"
      | "P"
      | "Q"
      | "R"
      | "S"
      | "T"
      | "U"
      | "V"
      | "W"
      | "X"
      | "Y"
      | "Z";

    const colorMap: Record<LetterKey, [string, string]> = {
      A: ["#ff7675", "#fd79a8"],
      B: ["#74b9ff", "#0984e3"],
      C: ["#55a3ff", "#3742fa"],
      D: ["#5f27cd", "#6c5ce7"],
      E: ["#1dd1a1", "#00cec9"],
      F: ["#feca57", "#ff9f43"],
      G: ["#ff6b6b", "#ee5a24"],
      H: ["#a29bfe", "#6c5ce7"],
      I: ["#fd79a8", "#e84393"],
      J: ["#fdcb6e", "#e17055"],
      K: ["#00b894", "#00cec9"],
      L: ["#e17055", "#d63031"],
      M: ["#74b9ff", "#0984e3"],
      N: ["#fd79a8", "#e84393"],
      O: ["#fdcb6e", "#f39c12"],
      P: ["#a29bfe", "#8e44ad"],
      Q: ["#55efc4", "#00b894"],
      R: ["#ff7675", "#d63031"],
      S: ["#74b9ff", "#2980b9"],
      T: ["#fd79a8", "#e91e63"],
      U: ["#fdcb6e", "#f39c12"],
      V: ["#a29bfe", "#9b59b6"],
      W: ["#55efc4", "#1abc9c"],
      X: ["#ff6b6b", "#e74c3c"],
      Y: ["#feca57", "#f1c40f"],
      Z: ["#6c5ce7", "#8e44ad"],
    };

    if (isFound) return ["#00b894", "#00cec9"];
    if (isSelected) return ["#6c5ce7", "#a29bfe"];
    if (isHighlighted) return ["#fdcb6e", "#e17055"];

    const letter = (cell.letter || "").toUpperCase();
    if ((letter as any) in colorMap) {
      return colorMap[letter as LetterKey];
    }
    return ["#ddd", "#bbb"];
  };
  //   const getGradientColors = (): [string, string] => {
  //     if (isFound) {
  //       return ["#00b894", "#00cec9"]; // Success green
  //     } else if (isSelected) {
  //       return ["#6c5ce7", "#a29bfe"]; // Selection purple
  //     } else if (isHighlighted) {
  //       return ["#fdcb6e", "#e17055"]; // Hint orange
  //     } else {
  //       // Default letter-based colors
  //       const colorMap: { [key: string]: [string, string] } = {
  //         A: ["#ff7675", "#fd79a8"],
  //         B: ["#74b9ff", "#0984e3"],
  //         C: ["#55a3ff", "#3742fa"],
  //         D: ["#5f27cd", "#6c5ce7"],
  //         E: ["#1dd1a1", "#00cec9"],
  //         F: ["#feca57", "#ff9f43"],
  //         G: ["#ff6b6b", "#ee5a24"],
  //         H: ["#a29bfe", "#6c5ce7"],
  //         I: ["#fd79a8", "#e84393"],
  //         J: ["#fdcb6e", "#e17055"],
  //         K: ["#00b894", "#00cec9"],
  //         L: ["#e17055", "#d63031"],
  //         M: ["#74b9ff", "#0984e3"],
  //         N: ["#fd79a8", "#e84393"],
  //         O: ["#fdcb6e", "#f39c12"],
  //         P: ["#a29bfe", "#8e44ad"],
  //         Q: ["#55efc4", "#00b894"],
  //         R: ["#ff7675", "#d63031"],
  //         S: ["#74b9ff", "#2980b9"],
  //         T: ["#fd79a8", "#e91e63"],
  //         U: ["#fdcb6e", "#f39c12"],
  //         V: ["#a29bfe", "#9b59b6"],
  //         W: ["#55efc4", "#1abc9c"],
  //         X: ["#ff6b6b", "#e74c3c"],
  //         Y: ["#feca57", "#f1c40f"],
  //         Z: ["#6c5ce7", "#8e44ad"],
  //       };

  //       return cell?.letter ? colorMap[cell.letter] : ["#ddd", "#bbb"];
  //     }
  //   };

  const containerStyle: Animated.AnimatedProps<ViewStyle> = {
    width: size,
    height: size,
    margin: 2,
    transform: [{ scale: Animated.multiply(scaleAnim, bounceAnim) }],
    shadowOpacity: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.2, 0.6],
    }),
    shadowRadius: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [2, 8],
    }),
    elevation: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [2, 8],
    }),
  };

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <TouchableOpacity
        style={styles.touchable}
        onPress={handlePress}
        activeOpacity={0.8}>
        <LinearGradient
          colors={getGradientColors()}
          style={styles.tile}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          {/* Letter text */}
          <Text style={[styles.letter, { fontSize: size * 0.4 }]}>
            {cell.letter}
          </Text>

          {/* Selection overlay */}
          {isSelected && (
            <Animated.View style={[styles.selectionOverlay]}>
              <LinearGradient
                colors={["rgba(255,255,255,0.3)", "transparent"]}
                style={styles.selectionGradient}
              />
            </Animated.View>
          )}

          {/* Found word overlay */}
          {isFound && (
            <Animated.View style={[styles.foundOverlay]}>
              <Text style={styles.checkmark}>✓</Text>
            </Animated.View>
          )}

          {/* Hint glow */}
          {isHighlighted && <Animated.View style={[styles.hintGlow]} />}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  touchable: {
    flex: 1,
    borderRadius: 8,
  },
  tile: {
    flex: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  letter: {
    color: "white",
    fontWeight: "bold",
    fontFamily: "Nunito-ExtraBold",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  selectionOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 8,
    overflow: "hidden",
  },
  selectionGradient: {
    flex: 1,
    borderRadius: 8,
  },
  foundOverlay: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: {
    color: "#00b894",
    fontSize: 10,
    fontWeight: "bold",
  },
  hintGlow: {
    position: "absolute",
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 10,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#fdcb6e",
    opacity: 0.8,
  },
});
