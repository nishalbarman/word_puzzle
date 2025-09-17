import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

type Props = {
  timeRemaining: number;
  totalTime: number;
  onTimeUp?: () => void;
};

export const GameTimer: React.FC<Props> = ({
  timeRemaining,
  totalTime,
  onTimeUp,
}) => {
  const progress = useRef(
    new Animated.Value(timeRemaining / Math.max(1, totalTime))
  ).current;
  const [prev, setPrev] = useState(timeRemaining);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: timeRemaining / Math.max(1, totalTime),
      duration: 250,
      useNativeDriver: false,
    }).start();
    if (timeRemaining <= 0 && prev > 0) {
      onTimeUp?.();
    }
    setPrev(timeRemaining);
  }, [timeRemaining, totalTime]);

  const widthInterpolate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: widthInterpolate }]} />
      </View>
      <Text style={styles.label}>{timeRemaining}s</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingHorizontal: 16, paddingBottom: 8 },
  track: {
    width: "100%",
    height: 10,
    backgroundColor: "rgba(255,255,255,0.5)",
    borderRadius: 8,
    overflow: "hidden",
  },
  fill: { height: "100%", backgroundColor: "#ff7675" },
  label: { marginTop: 6, fontWeight: "700", color: "#fff" },
});
