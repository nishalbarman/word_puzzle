import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  currentLevel: number;
  score: number;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
};

export const PauseMenu: React.FC<Props> = ({
  currentLevel,
  score,
  onResume,
  onRestart,
  onHome,
}) => {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>Paused</Text>
        <Text style={styles.sub}>
          Level {currentLevel} • Score {score}
        </Text>

        <TouchableOpacity
          style={[styles.btn, styles.resume]}
          onPress={onResume}>
          <Ionicons name="play" size={18} color="#fff" />
          <Text style={styles.btnText}>Resume</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.restart]}
          onPress={onRestart}>
          <Ionicons name="refresh" size={18} color="#fff" />
          <Text style={styles.btnText}>Restart</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.btn, styles.home]} onPress={onHome}>
          <Ionicons name="home" size={18} color="#2d3436" />
          <Text style={[styles.btnText, { color: "#2d3436" }]}>Home</Text>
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
    width: "80%",
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    elevation: 6,
  },
  title: { fontSize: 22, fontWeight: "800", color: "#2d3436" },
  sub: { marginTop: 4, fontSize: 12, color: "#636e72" },
  btn: {
    marginTop: 12,
    width: "80%",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  resume: { backgroundColor: "#6c5ce7" },
  restart: { backgroundColor: "#00cec9" },
  home: { backgroundColor: "#ecf0f1" },
  btnText: { color: "white", fontWeight: "800" },
});
