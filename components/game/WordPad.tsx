// src/components/game/WordPad.tsx
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  LayoutRectangle,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { SkiaWordPadLayer } from "../textures/SkiaWordPadLayer";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

type Props = {
  letters: string[];
  onConfirm: (word: string) => void;
  minLength?: number;
  disabled?: boolean;
  size?: number;
  circleDiameter?: number;
  onInteractingChange?: (active: boolean) => void; // tell parent to disable ScrollView
};

export const CircularWordPad: React.FC<Props> = ({
  letters,
  onConfirm,
  minLength = 3,
  disabled = false,
  size = 56,
  circleDiameter,
  onInteractingChange,
}) => {
  const [selectedIdxs, setSelectedIdxs] = useState<number[]>([]);
  const [tileRects, setTileRects] = useState<LayoutRectangle[]>([]);
  const tileRectsRef = useRef<LayoutRectangle[]>([]);
  const [pathPoints, setPathPoints] = useState<{ x: number; y: number }[]>([]);
  const [tail, setTail] = useState<{ x: number; y: number } | null>(null);

  const containerRef = useRef<View | null>(null);
  const [containerRect, setContainerRect] = useState<LayoutRectangle | null>(
    null
  );
  const containerRectRef = useRef<LayoutRectangle | null>(null);

  const tileRefs = useRef<Array<View | null>>([]);

  const n = Math.max(letters.length, 1);
  const r = useMemo(() => {
    if (circleDiameter) return circleDiameter / 2;
    const base = Math.min(SCREEN_WIDTH * 0.38, 170);
    return Math.min(
      base + Math.max(0, n - 8) * (size * 0.22),
      SCREEN_WIDTH * 0.45
    );
  }, [n, size, circleDiameter]);

  // Instead of hardcoding `cy = r + 18`, we calculate later based on container height
  const cx = SCREEN_WIDTH * 0.5;
  const step = (2 * Math.PI) / n;
  const start = -Math.PI / 2;

  const word = useMemo(
    () => selectedIdxs.map((i) => letters[i]).join(""),
    [selectedIdxs, letters]
  );

  const setTileRef = (el: View | null, idx: number) => {
    tileRefs.current[idx] = el;
  };

  const measureAll = useCallback(async () => {
    const containerPromise = new Promise<LayoutRectangle>((resolve) => {
      if (!containerRef.current)
        return resolve({ x: 0, y: 0, width: SCREEN_WIDTH, height: 0 });
      containerRef.current.measureInWindow((x, y, w, h) =>
        resolve({ x, y, width: w, height: h })
      );
    });
    const container = await containerPromise;
    setContainerRect(container);
    containerRectRef.current = container;

    const promises = tileRefs.current.map(
      (el) =>
        new Promise<LayoutRectangle>((resolve) => {
          if (!el) return resolve({ x: 0, y: 0, width: 0, height: 0 });
          el.measureInWindow((x, y, w, h) =>
            resolve({ x, y, width: w, height: h })
          );
        })
    );
    const rects = await Promise.all(promises);
    setTileRects(rects);
    tileRectsRef.current = rects;

    return { container, rects };
  }, []);

  const onPadLayout = useCallback(() => {
    measureAll().catch(() => {});
  }, [measureAll]);

  const hitIndex = (
    absX: number,
    absY: number,
    rectsParam?: LayoutRectangle[]
  ) => {
    const rectsToUse = rectsParam ?? tileRectsRef.current;
    const rad = size / 2;
    for (let i = 0; i < rectsToUse.length; i++) {
      const b = rectsToUse[i];
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      const dx = absX - cx;
      const dy = absY - cy;
      if (dx * dx + dy * dy <= rad * rad) return i;
    }
    return -1;
  };

  const smoothTail = (
    prev: { x: number; y: number },
    next: { x: number; y: number }
  ) => {
    const a = 0.55;
    return {
      x: prev.x + (next.x - prev.x) * a,
      y: prev.y + (next.y - prev.y) * a,
    };
  };

  const reset = () => {
    setSelectedIdxs([]);
    setPathPoints([]);
    setTail(null);
    onInteractingChange?.(false);
  };

  const pan = Gesture.Pan()
    .onBegin(async (e) => {
      if (disabled) return;
      onInteractingChange?.(true);

      const { container, rects } = await measureAll();

      const i = hitIndex(e.absoluteX, e.absoluteY, rects);
      if (i >= 0 && rects[i]?.width) {
        const b = rects[i];
        const cLocal = {
          x: b.x + b.width / 2 - container.x,
          y: b.y + b.height / 2 - container.y,
        };
        setSelectedIdxs([i]);
        setPathPoints([cLocal]);
        setTail({ x: e.absoluteX - container.x, y: e.absoluteY - container.y });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        setTail({ x: e.absoluteX - container.x, y: e.absoluteY - container.y });
      }
    })
    .onUpdate((e) => {
      if (disabled) return;

      const cont = containerRectRef.current ?? {
        x: 0,
        y: 0,
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
      };

      setTail((prev) => {
        const nextLocal = { x: e.absoluteX - cont.x, y: e.absoluteY - cont.y };
        if (!prev) return nextLocal;
        return smoothTail(prev, nextLocal);
      });

      const i = hitIndex(e.absoluteX, e.absoluteY, tileRectsRef.current);
      if (i < 0) return;

      setSelectedIdxs((prev) => {
        if (!prev.length) return prev;
        const last = prev[prev.length - 1];
        if (i === last) return prev;

        if (prev.length >= 2 && i === prev[prev.length - 2]) {
          setPathPoints((pp) => pp.slice(0, -1));
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          return prev.slice(0, -1);
        }

        if (!prev.includes(i) && tileRectsRef.current[i]?.width) {
          const b = tileRectsRef.current[i];
          const contRef = containerRectRef.current ?? {
            x: 0,
            y: 0,
            width: SCREEN_WIDTH,
            height: SCREEN_HEIGHT,
          };
          const cLocal = {
            x: b.x + b.width / 2 - contRef.x,
            y: b.y + b.height / 2 - contRef.y,
          };
          setPathPoints((pp) => [...pp, cLocal]);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          return [...prev, i];
        }
        return prev;
      });
    })
    .onEnd(() => {
      if (!disabled && word.length >= minLength) onConfirm(word);
      reset();
    })
    .onFinalize(reset)
    .runOnJS(true);

  const d = useMemo(() => {
    const all = tail ? [...pathPoints, tail] : pathPoints;
    if (all.length < 2) return "";
    return all.reduce(
      (acc, p, idx) => (idx ? `${acc} L ${p.x} ${p.y}` : `M ${p.x} ${p.y}`),
      ""
    );
  }, [pathPoints, tail]);

  const tileStyle = useMemo(
    () => ({ width: size, height: size, borderRadius: size / 2 }),
    [size]
  );
  const fontSize = Math.round(size * 0.42);

  // height for circle + tiles + padding
  const padHeight = r * 2 + size + 24;

  return (
    <GestureDetector gesture={pan}>
      <View
        ref={containerRef}
        onLayout={onPadLayout}
        style={{
          width: SCREEN_WIDTH,
          height: padHeight,
          alignItems: "center",
          justifyContent: "center", // <-- ensures centering inside parent
        }}
      >
        {/* Skia background */}
        <SkiaWordPadLayer
          width={SCREEN_WIDTH}
          height={padHeight}
          points={(tail ? [...pathPoints, tail] : pathPoints) as {
            x: number;
            y: number;
          }[]}
          selectedCenters={pathPoints}
        />

        {/* Tiles */}
        {(() => {
          // Recalculate cy based on parent height (padHeight)
          const cy = padHeight / 2;
          const centers = Array.from({ length: n }, (_, i) => ({
            x: cx + r * Math.cos(start + i * step),
            y: cy + r * Math.sin(start + i * step),
          }));

          return centers.map((c, idx) => {
            const isSel = selectedIdxs.includes(idx);
            return (
              <View
                key={`${letters[idx]}-${idx}`}
                ref={(el) => setTileRef(el, idx)}
                style={[
                  styles.tile,
                  tileStyle,
                  {
                    position: "absolute",
                    left: Math.round(c.x - size / 2),
                    top: Math.round(c.y - size / 2),
                  },
                ]}
              >
                <LinearGradient
                  colors={isSel ? ["#FE9503", "#FE9503"] : ["#e1b07a", "#c99254"]}
                  style={[styles.tileGrad, tileStyle]}
                >
                  <Text
                    style={[
                      styles.label,
                      { fontSize },
                      isSel && styles.labelSel,
                    ]}
                  >
                    {letters[idx]}
                  </Text>
                </LinearGradient>
              </View>
            );
          });
        })()}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: { width: "100%", justifyContent: "flex-end", paddingBottom: 0 },
  tile: {
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  tileGrad: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "rgba(80,45,15,0.25)",
  },
  label: {
    fontWeight: "900",
    color: "#5a3b22",
    textShadowColor: "rgba(0,0,0,0.25)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  labelSel: { color: "#fff" },
});
