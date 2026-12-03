import React, {useRef} from 'react';
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';

// Styles that place and size the button go on the pressable itself, so its
// touch area is the button. The rest (colour, shape, padding) goes on the
// view that squishes.
const OUTER = new Set([
  'position',
  'left',
  'right',
  'top',
  'bottom',
  'zIndex',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'opacity',
]);

const split = (style: StyleProp<ViewStyle>) => {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    (OUTER.has(key) ? outer : inner)[key] = value;
  }
  return {outer: outer as ViewStyle, inner: inner as ViewStyle};
};

/**
 * A pressable that squishes a little on touch, like the prototype's buttons.
 * `style` sizes, places and colours the visible box.
 */
export const Tap = ({
  style,
  children,
  disabled,
  scaleTo = 0.95,
  ...props
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: to === 1 ? 10 : 0,
    }).start();
  const {outer, inner} = split(style);
  return (
    <Pressable
      {...props}
      style={outer}
      disabled={disabled}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityState={{disabled: !!disabled, ...props.accessibilityState}}
      onPressIn={e => {
        spring(scaleTo);
        props.onPressIn?.(e);
      }}
      onPressOut={e => {
        spring(1);
        props.onPressOut?.(e);
      }}>
      <Animated.View style={[{flexGrow: 1}, inner, {transform: [{scale}]}]}>
        {children as React.ReactNode}
      </Animated.View>
    </Pressable>
  );
};
