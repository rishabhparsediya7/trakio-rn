import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {useTokens} from '../providers/ThemeContext';
import {SnackOutlet} from './Snack';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  label?: string;
  footer?: React.ReactNode;
};

/** A bottom sheet over a dimmed screen. Tapping outside or Back closes it. */
export const Sheet = (props: Props) => (
  // The sheet gets its own window that reaches under the navigation bar on
  // every Android version, so its insets are measured in that window, not
  // the screen behind it.
  <Modal
    visible={props.visible}
    transparent
    statusBarTranslucent
    navigationBarTranslucent
    animationType="fade"
    onRequestClose={props.onClose}>
    <SafeAreaProvider>
      <SheetBody {...props} />
    </SafeAreaProvider>
  </Modal>
);

const SheetBody = ({visible, onClose, children, footer, label}: Props) => {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;
  const {height} = useWindowDimensions();
  const [area, setArea] = useState(0);
  // The sheet's window isn't resized for the keyboard, so the sheet lifts
  // itself above it. The height Android reports leaves out the navigation
  // bar, which the sheet clears separately.
  const [keyboard, setKeyboard] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', e =>
      setKeyboard(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      rise.setValue(0);
      Animated.spring(rise, {
        toValue: 1,
        useNativeDriver: true,
        speed: 14,
        bounciness: 6,
      }).start();
    }
  }, [visible, rise]);

  const bottom = keyboard || insets.bottom;
  const room = Math.max(0, (area || height) - bottom - insets.top);

  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      onLayout={e => setArea(e.nativeEvent.layout.height)}>
      <Pressable
        accessibilityLabel="Close"
        style={[StyleSheet.absoluteFill, {backgroundColor: t.scrim}]}
        onPress={onClose}
      />
      <View
        style={{flex: 1, justifyContent: 'flex-end'}}
        pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          style={{
            backgroundColor: t.surface,
            borderTopLeftRadius: 36,
            borderTopRightRadius: 36,
            paddingHorizontal: 24,
            paddingTop: 14,
            paddingBottom: keyboard ? 16 : insets.bottom + 30,
            gap: 18,
            marginBottom: keyboard,
            maxHeight: room,
            transform: [
              {
                translateY: rise.interpolate({
                  inputRange: [0, 1],
                  outputRange: [400, 0],
                }),
              },
            ],
          }}>
          <View
            style={{
              alignSelf: 'center',
              width: 44,
              height: 5,
              borderRadius: 3,
              backgroundColor: t.line,
            }}
          />
          {/* Scrolls when the content is taller than the room left, which
              mostly happens while the keyboard is open. */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{flexShrink: 1}}
            contentContainerStyle={{gap: 18}}>
            {children}
          </ScrollView>
          {footer}
        </Animated.View>
      </View>
      <SnackOutlet
        bottom={keyboard ? keyboard + 16 : Math.max(insets.bottom, 24) + 16}
      />
    </KeyboardAvoidingView>
  );
};
