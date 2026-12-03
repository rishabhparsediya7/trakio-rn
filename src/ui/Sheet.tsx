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
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTokens} from '../providers/ThemeContext';
import {SnackOutlet} from './Snack';

/** A bottom sheet over a dimmed screen. Tapping outside or Back closes it. */
export const Sheet = ({
  visible,
  onClose,
  children,
  label,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  label?: string;
}) => {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;
  const {height} = useWindowDimensions();
  // Android doesn't resize a modal for the keyboard (the app uses
  // adjustNothing), so the sheet lifts itself above it.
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

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
              paddingBottom: keyboard ? keyboard + 16 : 30 + insets.bottom,
              gap: 18,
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
            {/* Scrolls only while the keyboard leaves too little room. The
                same tree either way, so a focused field keeps its focus. */}
            <ScrollView
              scrollEnabled={keyboard > 0}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={{maxHeight: height - keyboard - insets.top - 120}}
              contentContainerStyle={{gap: 18}}>
              {children}
            </ScrollView>
          </Animated.View>
        </View>
        <SnackOutlet
          bottom={keyboard ? keyboard + 16 : Math.max(insets.bottom, 24) + 16}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};
