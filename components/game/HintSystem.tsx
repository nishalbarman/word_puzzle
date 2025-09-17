import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type HintType = "reveal_letter" | "shuffle_letters" | "show_first_letter";

type Props = {
  availableCoins: number;
  onHintUsed: (type: HintType) => void;
};

const HINTS: Array<{
  key: HintType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  cost: number;
}> = [
  { key: "reveal_letter", label: "Letter", icon: "text-outline", cost: 10 },
  {
    key: "show_first_letter",
    label: "First",
    icon: "scan-outline",
    cost: 8,
  },
  {
    key: "shuffle_letters",
    label: "Shuffle",
    icon: "shuffle-outline",
    cost: 5,
  },
];

export const HintSystem: React.FC<Props> = ({ availableCoins, onHintUsed }) => {
  return (
    <View style={styles.container}>
      {HINTS.map((h) => {
        const disabled = availableCoins < h.cost;
        return (
          <TouchableOpacity
            key={h.key}
            style={[styles.hintBtn, disabled && styles.disabled]}
            onPress={() => !disabled && onHintUsed(h.key)}>
            <Ionicons
              name={h.icon}
              size={18}
              color={disabled ? "#b2bec3" : "#2d3436"}
            />
            <Text style={[styles.hintText, disabled && styles.disabledText]}>
              {h.label}
            </Text>
            <View style={styles.costPill}>
              <Ionicons name="diamond" size={12} color="#4ecdc4" />
              <Text style={styles.costText}>{h.cost}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  hintBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "white",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    elevation: 2,
  },
  disabled: { opacity: 0.6 },
  disabledText: { color: "#b2bec3" },
  hintText: { fontWeight: "700", color: "#2d3436" },
  costPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ecfdf5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  costText: { fontSize: 12, fontWeight: "800", color: "#10b981" },
});
