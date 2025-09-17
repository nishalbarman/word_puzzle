import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  visible: boolean;
  stars: number;
  score: number;
  coinsEarned: number;
  completionPercentage: number;
  timeBonus: number;
  isNewRecord?: boolean;
  canAdvance?: boolean;
  onRestart: () => void;
  onNextLevel: () => void;
  onHome: () => void;
};

export const GameCompleteModal: React.FC<Props> = ({
  visible,
  stars,
  score,
  coinsEarned,
  completionPercentage,
  timeBonus,
  isNewRecord = false,
  canAdvance = true,
  onRestart,
  onNextLevel,
  onHome,
}) => {
  if (!visible) return null;

  const starArr = [0, 1, 2].map((i) => (
    <Ionicons
      key={i}
      name="star"
      size={28}
      color={i < stars ? "#ffd93d" : "#dfe6e9"}
    />
  ));

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>Level Complete</Text>
        <View style={styles.starRow}>{starArr}</View>
        {isNewRecord && <Text style={styles.badge}>New Record!</Text>}

        <View style={styles.stats}>
          <Text style={styles.statLine}>
            Score: <Text style={styles.bold}>{score}</Text>
          </Text>
          <Text style={styles.statLine}>
            Coins: <Text style={styles.bold}>+{coinsEarned}</Text>
          </Text>
          <Text style={styles.statLine}>
            Completion: <Text style={styles.bold}>{completionPercentage}%</Text>
          </Text>
          {timeBonus > 0 && (
            <Text style={styles.statLine}>
              Time Bonus: <Text style={styles.bold}>+{timeBonus}</Text>
            </Text>
          )}
        </View>

        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.btn, styles.secondary]}
            onPress={onRestart}>
            <Ionicons name="refresh" size={18} color="#2d3436" />
            <Text style={[styles.btnText, { color: "#2d3436" }]}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, canAdvance ? styles.primary : styles.disabled]}
            onPress={onNextLevel}
            disabled={!canAdvance}>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
            <Text style={styles.btnText}>Next</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.btn, styles.tertiary]}
          onPress={onHome}>
          <Ionicons name="home" size={18} color="#6c5ce7" />
          <Text style={[styles.btnText, { color: "#6c5ce7" }]}>Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    elevation: 6,
  },
  title: { fontSize: 20, fontWeight: "800", color: "#2d3436" },
  starRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  badge: { marginTop: 6, color: "#6c5ce7", fontWeight: "800" },
  stats: { marginTop: 10, gap: 4, width: "100%" },
  statLine: { fontSize: 14, color: "#636e72", textAlign: "center" },
  bold: { fontWeight: "800", color: "#2d3436" },
  row: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    flex: 1,
  },
  primary: { backgroundColor: "#6c5ce7" },
  secondary: { backgroundColor: "#ecf0f1" },
  tertiary: { backgroundColor: "#f3e8ff", marginTop: 8, width: "100%" },
  disabled: { backgroundColor: "#b2bec3" },
  btnText: { color: "white", fontWeight: "800" },
});
