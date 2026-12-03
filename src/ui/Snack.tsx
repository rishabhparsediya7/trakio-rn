import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {Animated, View} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {Tap} from './Tap';
import {T} from './Text';

type Snack = {text: string; undo?: () => void; key: number};

const SnackContext = createContext<(text: string, undo?: () => void) => void>(
  () => {},
);

/** Short messages at the bottom, with Undo when an action can be taken back. */
export const SnackProvider = ({children}: {children: React.ReactNode}) => {
  const [snack, setSnack] = useState<Snack | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const say = useCallback((text: string, undo?: () => void) => {
    clearTimeout(timer.current);
    setSnack({text, undo, key: Date.now()});
    timer.current = setTimeout(() => setSnack(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <SnackContext.Provider value={say}>
      {children}
      {snack ? (
        <SnackBar
          key={snack.key}
          snack={snack}
          onUndo={() => {
            clearTimeout(timer.current);
            setSnack(null);
            snack.undo?.();
          }}
        />
      ) : null}
    </SnackContext.Provider>
  );
};

const SnackBar = ({snack, onUndo}: {snack: Snack; onUndo: () => void}) => {
  const t = useTokens();
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(rise, {
      toValue: 1,
      useNativeDriver: true,
      speed: 16,
      bounciness: 4,
    }).start();
  }, [rise]);
  return (
    <View
      pointerEvents="box-none"
      style={{position: 'absolute', left: 14, right: 14, bottom: 112}}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={{
          minHeight: 60,
          paddingLeft: 20,
          paddingRight: 10,
          borderRadius: 24,
          backgroundColor: t.snack,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          opacity: rise,
          transform: [
            {
              translateY: rise.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
          ],
        }}>
        <T v="body" color={t.onSnack} style={{flex: 1, paddingVertical: 12}}>
          {snack.text}
        </T>
        {snack.undo ? (
          <Tap
            onPress={onUndo}
            style={{
              height: 48,
              paddingHorizontal: 14,
              justifyContent: 'center',
            }}>
            <T v="bodyBold" color={t.snackAct}>
              Undo
            </T>
          </Tap>
        ) : null}
      </Animated.View>
    </View>
  );
};

export const useSnack = () => useContext(SnackContext);
