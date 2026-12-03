import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  Text,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {type} from '../../theme/type';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title?: string;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  variant?: 'primary' | 'outline' | 'ghost';
  children?: React.ReactNode;
}

/** The older button, drawn in the new style: big, round, brand blue. */
const Button: React.FC<ButtonProps> = ({
  title,
  loading = false,
  style,
  textStyle,
  disabled,
  icon,
  children,
  variant = 'primary',
  ...rest
}) => {
  const t = useTokens();
  const [bg, fg] =
    variant === 'outline'
      ? [t.surface2, t.text]
      : variant === 'ghost'
      ? ['transparent', t.brand]
      : [t.brand, t.onBrand];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: !!(disabled || loading)}}
      disabled={disabled || loading}
      style={({pressed}) => [
        {
          minHeight: 60,
          paddingHorizontal: 20,
          borderRadius: 26,
          backgroundColor: disabled ? t.surface2 : bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          transform: [{scale: pressed ? 0.97 : 1}],
        },
        style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon}
          {title ? (
            <Text
              style={[
                type.bodyBold,
                {color: disabled ? t.muted : fg},
                textStyle,
              ]}>
              {title}
            </Text>
          ) : (
            children
          )}
        </>
      )}
    </Pressable>
  );
};

export default Button;
