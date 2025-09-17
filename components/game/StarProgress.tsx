import React, { useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Props = {
  score: number;
  targetScore: number;
};

export const StarProgress: React.FC<Props> = ({ score, targetScore }) => {
  const thresholds = useMemo(() => {
    const t1 = Math.round(targetScore / 3);
    const t2 = Math.round((2 * targetScore) / 3);
    const t3 = targetScore;
    return [t1, t2, t3];
  }, [targetScore]);

  const filled = useMemo(() => thresholds.filter((t) => score >= t).length, [score, thresholds]);
  const pct = Math.min(1, score / (thresholds[2] || 1));

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <LinearGradient colors={['#ffd54f', '#ffca28']} style={[styles.fill, { width: `${pct * 100}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
      </View>
      <View style={styles.stars}>
        {[0, 1, 2].map((i) => (
          <Text key={i} style={[styles.star, filled > i && styles.starOn]}>★</Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { width: '100%', paddingHorizontal: 16, alignItems: 'center', marginBottom: 8 },
  track: { width: '100%', height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: 8 },
  stars: { flexDirection: 'row', gap: 6, marginTop: 6 },
  star: { fontSize: 16, color: 'rgba(255,255,255,0.45)' },
  starOn: { color: '#ffd54f' },
});
