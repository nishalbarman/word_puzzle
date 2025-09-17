import { Canvas, Image, useImage } from "@shopify/react-native-skia";
import React, { useMemo } from "react";
import { Dimensions, Platform, StyleSheet, Text, View } from "react-native";

type Props = {
  targets: string[]; // uppercase
  found: string[]; // uppercase
  glowOnReveal?: boolean; // default true
};

export const TargetBoard: React.FC<Props> = ({
  targets,
  found,
  glowOnReveal = true,
}) => {
  const groups = useMemo(() => {
    const map: Record<number, string[]> = {};
    targets.forEach((w) => {
      const L = w.length;
      map[L] = map[L] ? [...map[L], w] : [w];
    });
    return Object.entries(map).sort((a, b) => Number(a[0]) - Number(b[0]));
  }, [targets]);

  const { width } = Dimensions.get("window");

  // ✅ useImage works fine with remote URL
  const img = useImage(require("@/assets/textures/load_words.png"));

  return (
    <View
      style={{
        height: Dimensions.get("window").height / 2,
        width: "100%",
        alignItems: "center",
        justifyContent: "center",
      }}>
      <View style={styles.board}>
        {/* Background with Skia */}
        <Canvas style={StyleSheet.absoluteFill}>
          {img && (
            <Image
              image={img}
              x={0}
              y={0}
              width={width}
              height={200}
              fit="fill"
            />
          )}
        </Canvas>

        {/* Foreground slots */}
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          {groups.map(([lenStr, words]) => {
            const len = Number(lenStr);
            return (
              <View key={len} style={styles.row}>
                {words.map((w, i) => {
                  const isFound = found.includes(w);
                  return (
                    <View
                      key={`${w}-${i}`}
                      style={[styles.slot, isFound && styles.slotFound]}>
                      <Text
                        style={[
                          styles.slotText,
                          isFound && styles.slotTextFound,
                        ]}>
                        {isFound ? w : "".padEnd(len, " ")}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  board: {
    width: "100%",
    minHeight: 270,
    borderRadius: 8,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 6,
    gap: 6,
  },
  slot: {
    minWidth: 38,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.25)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
      },
      android: { elevation: 3 },
    }),
  },
  slotFound: {
    backgroundColor: "rgba(255,255,255,0.85)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.75)",
  },
  slotText: {
    color: "rgba(255,255,255,0.85)",
    letterSpacing: 2,
    fontWeight: "800",
    textAlign: "center",
  },
  slotTextFound: { color: "#5a3b22" },
});
