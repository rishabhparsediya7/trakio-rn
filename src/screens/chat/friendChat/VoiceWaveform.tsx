import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from 'react-native';

// A stylized pulse. Playback time determines which bars are highlighted.
const heights = [
  4, 7, 5, 9, 15, 22, 12, 6, 11, 15, 8, 5, 7, 4, 6, 12, 19, 25, 15, 8, 10, 17,
  12, 6, 4, 8, 13, 9, 5, 4,
];

type Props = {
  color: string;
  playing: boolean;
  position: number;
  duration: number;
};

export function VoiceWaveform({color, playing, position, duration}: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    if (!playing) {
      return;
    }
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => subscription.remove();
  }, [playing]);

  // Interpolate between the player's position updates on the native UI thread.
  const fraction = Math.min(1, position / Math.max(1, duration));
  useEffect(() => {
    if (!playing || reduceMotion) {
      progress.setValue(fraction);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(0, duration - position),
      easing: Easing.linear,
      isInteraction: false,
      useNativeDriver: true,
    });
    progress.setValue(fraction);
    animation.start();
    return () => animation.stop();
  }, [duration, fraction, playing, position, progress, reduceMotion]);

  return (
    <View style={styles.wave} pointerEvents="none">
      {playing && !reduceMotion ? (
        <PulseBars color={color} progress={progress} />
      ) : (
        heights.map((height, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              {height, backgroundColor: color},
              (index + 0.5) / heights.length > fraction && styles.upcoming,
            ]}
          />
        ))
      )}
    </View>
  );
}

// Keep native interpolation nodes attached across playback position updates.
const PulseBars = React.memo(function PulseBars({
  color,
  progress,
}: {
  color: string;
  progress: Animated.Value;
}) {
  return (
    <>
      {heights.map((height, index) => {
        const at = (index + 0.5) / heights.length;
        const opacity = progress.interpolate({
          inputRange: [at - 0.04, at],
          outputRange: [0.45, 1],
          extrapolate: 'clamp',
        });
        const scaleY = progress.interpolate({
          inputRange: [at - 0.08, at, at + 0.05, at + 0.09, at + 0.15],
          outputRange: [1, 1.45, 0.9, 1.18, 1],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.bar,
              {height, backgroundColor: color, opacity, transform: [{scaleY}]},
            ]}
          />
        );
      })}
    </>
  );
});

const styles = StyleSheet.create({
  wave: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  upcoming: {opacity: 0.45},
  bar: {width: '2%', borderRadius: 2},
});
