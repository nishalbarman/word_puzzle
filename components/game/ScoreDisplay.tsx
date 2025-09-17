import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Props = {
  score: number;
  targetScore: number;
  wordsFound: number;
  totalWords: number;
};

export const ScoreDisplay: React.FC<Props> = ({ score, targetScore, wordsFound, totalWords }) => {
  const ratio = Math.max(0, Math.min(1, score / Math.max(1, targetScore)));
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.score}>Score: {score}</Text>
        <Text style={styles.words}>{wordsFound}/{totalWords} words</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
      <Text style={styles.target}>Target: {targetScore}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  score: { fontSize: 16, fontWeight: '800', color: '#2d3436' },
  words: { fontSize: 14, fontWeight: '700', color: '#636e72' },
  track: { height: 10, backgroundColor: '#ecf0f1', borderRadius: 8, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#6c5ce7' },
  target: { marginTop: 6, fontSize: 12, color: '#636e72' },
});
