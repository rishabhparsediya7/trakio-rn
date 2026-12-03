import React from 'react';
import {Text as RNText, TextProps} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {type, TypeVariant} from '../theme/type';

/** All text in the new screens. `v` picks a step of the type scale. */
export const T = ({
  v = 'body',
  color,
  style,
  ...props
}: TextProps & {v?: TypeVariant; color?: string}) => {
  const t = useTokens();
  return (
    <RNText {...props} style={[type[v], {color: color ?? t.text}, style]} />
  );
};
