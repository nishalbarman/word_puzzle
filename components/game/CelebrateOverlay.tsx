import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
// import LottieView from 'lottie-react-native';

export type CelebrateOverlayRef = { play: () => void };

export const CelebrateOverlay = forwardRef<CelebrateOverlayRef>((_, ref) => {
  // const lottieRef = useRef<LottieView>(null);

  useImperativeHandle(ref, () => ({
    play: () => {
      // lottieRef.current?.reset();
      // lottieRef.current?.play();
      // Placeholder: add a small temporary view or log until Lottie asset is added
      // console.log('confetti!');
    },
  }));

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {/* <LottieView
        ref={lottieRef}
        source={require('../../assets/lottie/confetti.json')}
        autoPlay={false}
        loop={false}
        style={{ width: '100%', height: '100%' }}
      /> */}
    </View>
  );
});

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 30 },
});
