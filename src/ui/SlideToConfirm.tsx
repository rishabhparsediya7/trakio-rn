import React, {useRef, useState} from 'react';
import {Animated, LayoutChangeEvent, PanResponder, View} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {Icon} from './Icon';
import {T} from './Text';

const KNOB = 56;

/**
 * Drag the knob to the end to confirm. Used for "I paid" so a payment is never
 * recorded by an accidental tap.
 */
export const SlideToConfirm = ({
  label,
  onConfirm,
  accessibilityLabel,
}: {
  label: string;
  onConfirm: () => void;
  accessibilityLabel: string;
}) => {
  const t = useTokens();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const max = Math.max(1, width - KNOB - 12);
  const maxRef = useRef(max);
  maxRef.current = max;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) =>
        x.setValue(Math.max(0, Math.min(maxRef.current, g.dx))),
      onPanResponderRelease: (_, g) => {
        if (g.dx >= maxRef.current * 0.92) {
          Animated.timing(x, {
            toValue: maxRef.current,
            duration: 80,
            useNativeDriver: true,
          }).start(() => {
            onConfirm();
            x.setValue(0);
          });
        } else {
          Animated.spring(x, {toValue: 0, useNativeDriver: true}).start();
        }
      },
    }),
  ).current;

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={[{name: 'activate', label: accessibilityLabel}]}
      onAccessibilityAction={() => onConfirm()}
      style={{
        height: 68,
        borderRadius: 28,
        backgroundColor: t.oweC,
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          alignItems: 'center',
          paddingLeft: 40,
          opacity: x.interpolate({
            inputRange: [0, max * 0.6 || 1],
            outputRange: [1, 0],
            extrapolate: 'clamp',
          }),
        }}>
        <T v="bodyBold" color={t.onOweC}>
          {label}
        </T>
      </Animated.View>
      <Animated.View
        {...pan.panHandlers}
        style={{
          position: 'absolute',
          left: 6,
          width: KNOB,
          height: KNOB,
          borderRadius: 22,
          backgroundColor: t.onOweC,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{translateX: x}],
        }}>
        <Icon name="arrow" color={t.oweC} size={24} weight={2.8} />
      </Animated.View>
    </View>
  );
};
