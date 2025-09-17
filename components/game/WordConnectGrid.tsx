// src/components/game/SimpleWordPad.tsx

import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  LayoutChangeEvent,
  Dimensions,
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type Props = {
  letters: string[];
  onConfirm: (word: string) => void;
  minLength?: number;
};

export const SimpleWordPad: React.FC<Props> = ({
  letters,
  onConfirm,
  minLength = 3,
}) => {
  const [layout, setLayout] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [selected, setSelected] = useState<number[]>([]);

  // semicircle params
  const count = letters.length;
  const radius = Math.min(SCREEN_WIDTH * 0.4, 140);
  const center = { x: layout.w / 2, y: layout.h };

  // tile positions
  const positions = letters.map((_, i) => {
    const angle = Math.PI - ((i + 1) * Math.PI) / (count + 1);
    return {
      x: center.x + radius * Math.cos(angle) - 24,
      y: center.y + radius * Math.sin(angle) - 24,
    };
  });

  const word = selected.map(i => letters[i]).join('');

  // hit test circle of radius 24
  const hitTest = (px: number, py: number) => {
    positions.forEach((pos, idx) => {
      const dx = px - (layout.x + pos.x + 24);
      const dy = py - (layout.y + pos.y + 24);
      if (dx * dx + dy * dy <= 24 * 24 && !selected.includes(idx)) {
        setSelected(s => [...s, idx]);
      }
    });
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: ({ nativeEvent }) =>
        hitTest(nativeEvent.pageX, nativeEvent.pageY),
      onPanResponderMove: ({ nativeEvent }) =>
        hitTest(nativeEvent.pageX, nativeEvent.pageY),
      onPanResponderRelease: () => {
        if (word.length >= minLength) onConfirm(word);
        setSelected([]);
      },
    })
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setLayout({ x, y, w: width, h: height });
  };

  return (
    <View style={styles.container} onLayout={onLayout} {...pan.panHandlers}>
      {/* semicircle background */}
      <View style={styles.background} />

      {/* tiles */}
      {letters.map((ch, idx) => {
        const sel = selected.includes(idx);
        const pos = positions[idx] || { x: 0, y: 0 };
        return (
          <View
            key={idx}
            style={[
              styles.tile,
              sel ? styles.tileSel : styles.tileBase,
              { left: pos.x, top: pos.y },
            ]}
          >
            <Text style={[styles.ch, sel && styles.chSel]}>{ch}</Text>
          </View>
        );
      })}

      {/* word preview */}
      <View style={styles.wordDisplay}>
        <Text style={styles.wordText}>
          {word || 'Swipe letters'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 200,
    width: '100%',
  },
  background: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: '#8B4513',
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
  },
  tile: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,      // half of 48 for perfect circle
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  tileBase: {
    backgroundColor: '#DEB887',
  },
  tileSel: {
    backgroundColor: '#4CAF50',
  },
  ch: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8B4513',
  },
  chSel: {
    color: '#fff',
  },
  wordDisplay: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  wordText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
});
