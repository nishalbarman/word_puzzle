import {
  Blur,
  Canvas,
  Circle,
  Group,
  Skia,
  Path as SkPathNode,
} from "@shopify/react-native-skia";
import React, { useMemo } from "react";
import { ViewStyle } from "react-native";

type Point = { x: number; y: number };

type Props = {
  width: number;
  height: number;
  woodTextureUri?: string;
  boardRadius?: number; // corner radius
  points: Point[]; // [p0, p1, ..., tail]
  selectedCenters?: Point[]; // optional halos
  style?: ViewStyle;
};

export const SkiaWordPadLayer: React.FC<Props> = ({
  width,
  points,
  selectedCenters = [],
  style,
}) => {
  // 2) Build SkPath from points (array of Point, not nested arrays)
  const skPath = useMemo(() => {
    if (!Array.isArray(points) || points.length < 2) return null;
    const p = Skia.Path.Make();
    const p0 = points[0];
    p.moveTo(p0.x, p0.y);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      // cubic smoothing between prev -> cur
      const cx1 = prev.x + (cur.x - prev.x) * 0.3;
      const cy1 = prev.y + (cur.y - prev.y) * 0.3;
      const cx2 = prev.x + (cur.x - prev.x) * 0.7;
      const cy2 = prev.y + (cur.y - prev.y) * 0.7;
      p.cubicTo(cx1, cy1, cx2, cy2, cur.x, cur.y);
    }
    return p;
  }, [points]);

  return (
    <Canvas style={[{ width, height: 270 }, style]}>
      {/* Board texture clipped to rounded-rect */}
      {/* Halos */}
      {Array.isArray(selectedCenters) &&
        selectedCenters.map((c, i) => (
          <Group key={`halo-${i}`}>
            <Blur blur={3} />
            <Circle cx={c.x} cy={c.y} r={18} color="rgba(255,255,255,0.14)" />
          </Group>
        ))}

      {/* Glow path */}
      {skPath && (
        <Group>
          <Group>
            <Blur blur={10} />
            <SkPathNode
              path={skPath}
              style="stroke"
              strokeWidth={10}
              color="#e7924cff"
            />
          </Group>
          <SkPathNode
            path={skPath}
            style="stroke"
            strokeWidth={7}
            color="#e7924cff"
          />
        </Group>
      )}
    </Canvas>
  );
};
