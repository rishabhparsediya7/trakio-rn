import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useTokens} from '../providers/ThemeContext';
import {cookiePath} from './shapes';

/** A burst to play: where it starts, inside the view that holds Confetti. */
export type Burst = {x: number; y: number; key: number};

const PIECES = 30;
const DURATION = 1150;
// The sheet that started this is still fading out for the first moments.
const DELAY = 220;
/** How far through the burst the pieces stop flying out and start to fall. */
const PEAK = 0.42;
const STAR = cookiePath(8, 14);

const OUT = [0, 0.25, 0.5, 0.75, 1];

type Piece = {dx: number; dy: number; turn: number; size: number; kind: number};

/** Pieces fan out over the list: mostly up and across, a few downwards. */
const makePieces = (): Piece[] =>
  Array.from({length: PIECES}, (_, i) => {
    const angle =
      ((-115 + (163 * (i + Math.random())) / PIECES) * Math.PI) / 180;
    const reach = 70 + Math.random() * 220;
    return {
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach * 0.9,
      turn: Math.round(Math.random() * 180),
      size: 11 + Math.round(Math.random() * 5),
      kind: i % 3,
    };
  });

/**
 * A short burst of paper from one spot, for the moment you and a friend are
 * even. It never takes touches, and doesn't play when the phone is set to
 * reduce motion. Put it last in a view that fills the screen.
 */
export const Confetti = ({burst}: {burst: Burst | null}) => {
  const [playing, setPlaying] = useState<Burst | null>(null);

  useEffect(() => {
    if (!burst) {
      return;
    }
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduced => {
        if (live && !reduced) {
          setPlaying(burst);
        }
      });
    return () => {
      live = false;
    };
  }, [burst]);

  return playing ? (
    <Pieces key={playing.key} burst={playing} onDone={() => setPlaying(null)} />
  ) : null;
};

const Pieces = ({burst, onDone}: {burst: Burst; onDone: () => void}) => {
  const t = useTokens();
  const [pieces] = useState(makePieces);
  const time = useRef(new Animated.Value(0)).current;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const run = Animated.timing(time, {
      toValue: 1,
      duration: DURATION,
      delay: DELAY,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start(({finished}) => finished && done.current());
    return () => run.stop();
  }, [time]);

  const colors = [t.brand, t.owedC, t.oweC, t.moneyC, t.owed];
  const inputRange = [...OUT.map(p => p * PEAK), 0.7, 1];
  // Quick at first, then slowing down, like paper in the air.
  const fly = OUT.map(p => 1 - Math.pow(1 - p, 3));

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        overflow: 'hidden',
      }}>
      {pieces.map((p, i) => {
        const color = colors[i % colors.length];
        const path = (to: number, fall: number) =>
          time.interpolate({
            inputRange,
            outputRange: [
              ...fly.map(f => f * to),
              to * 1.05 + fall * 0.35,
              to * 1.08 + fall,
            ],
          });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: burst.x - p.size / 2,
              top: burst.y - p.size / 2,
              opacity: time.interpolate({
                inputRange: [0, 0.06, 0.65, 1],
                outputRange: [0, 1, 1, 0],
              }),
              transform: [
                {translateX: path(p.dx, 0)},
                {translateY: path(p.dy, 120)},
                {
                  rotate: time.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.turn + 160}deg`],
                  }),
                },
              ],
            }}>
            {p.kind === 2 ? (
              <Svg width={p.size + 4} height={p.size + 4} viewBox="0 0 100 100">
                <Path d={STAR} fill={color} />
              </Svg>
            ) : (
              <View
                style={{
                  width: p.kind ? 7 : p.size - 1,
                  height: p.kind ? p.size + 4 : p.size - 1,
                  borderRadius: p.kind ? 3 : p.size,
                  backgroundColor: color,
                }}
              />
            )}
          </Animated.View>
        );
      })}
    </View>
  );
};
