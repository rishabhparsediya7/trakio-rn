import React, {useEffect, useRef} from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useTokens} from '../providers/ThemeContext';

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
              paddingBottom: 30 + insets.bottom,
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
            {children}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
