import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  level: number;
  score: number;
  coins: number;
  lives?: number;
  onPause: () => void;
  onHint?: () => void;
};

export const GameHUD: React.FC<Props> = ({
  level,
  score,
  coins,
  lives = 5,
  onPause,
  onHint,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.pill}>
          <Ionicons name="flag-outline" size={16} color="#6c5ce7" />
          <Text style={styles.levelText}>Lv {level}</Text>
        </View>
        <View style={styles.pill}>
          <Ionicons name="heart" size={16} color="#ff6b6b" />
          <Text style={styles.pillText}>{lives}</Text>
        </View>
      </View>

      <View style={styles.center}>
        <Text style={styles.scoreLabel}>Score</Text>
        <Text style={styles.scoreValue}>{score}</Text>
      </View>

      <View style={styles.right}>
        <View style={styles.pill}>
          <Ionicons name="diamond" size={16} color="#4ecdc4" />
          <Text style={styles.pillText}>{coins}</Text>
        </View>
        <TouchableOpacity onPress={onHint} style={styles.iconButton}>
          <Ionicons name="bulb-outline" size={20} color="#feca57" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onPause} style={styles.iconButton}>
          <Ionicons name="pause" size={20} color="#2d3436" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 8 },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
    elevation: 2,
  },
  pillText: { fontWeight: "700", color: "#2d3436" },
  levelText: { fontWeight: "700", color: "#6c5ce7" },
  center: { alignItems: "center" },
  scoreLabel: { fontSize: 12, color: "#636e72" },
  scoreValue: { fontSize: 22, fontWeight: "800", color: "#2d3436" },
  iconButton: {
    backgroundColor: "white",
    padding: 8,
    borderRadius: 12,
    elevation: 2,
  },
});
