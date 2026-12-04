import React, {useId} from 'react';
import {View} from 'react-native';
import Svg, {ClipPath, Defs, G, Path, Rect} from 'react-native-svg';
import {useTokens} from '../providers/ThemeContext';
import {cookiePath} from './shapes';
import {T} from './Text';

/** The brand's own colours: the same in light and dark, like the app icon. */
const MARK_BLUE = '#2438E0';
const MARK_TEAL = '#97EBE0';
const COOKIE = cookiePath(9, 4);

/**
 * The app icon: a cookie split in two, you and them. Drawn on the icon's
 * 108 grid and cropped to the 72 a launcher shows, so it matches the icon.
 */
export const AppMark = ({
  size = 40,
  radius,
}: {
  size?: number;
  radius?: number;
}) => {
  const id = useId().replace(/:/g, '');
  const cookie = <Path d={COOKIE} transform="translate(23 23) scale(0.62)" />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius ?? size * 0.3,
        overflow: 'hidden',
      }}>
      <Svg width={size} height={size} viewBox="18 18 72 72">
        <Defs>
          <ClipPath id={`${id}a`}>
            <Path d="M0 0H108L0 108Z" />
          </ClipPath>
          <ClipPath id={`${id}b`}>
            <Path d="M108 0V108H0Z" />
          </ClipPath>
        </Defs>
        <Rect x={0} y={0} width={108} height={108} fill={MARK_BLUE} />
        <G transform="translate(54 54) scale(0.78) translate(-54 -54)">
          <G
            clipPath={`url(#${id}a)`}
            transform="translate(-2.6 -2.6)"
            fill="#FFFFFF">
            {cookie}
          </G>
          <G
            clipPath={`url(#${id}b)`}
            transform="translate(2.6 2.6)"
            fill={MARK_TEAL}>
            {cookie}
          </G>
        </G>
      </Svg>
    </View>
  );
};

/** The mark and the name, as at the top of the signed-out screens. */
export const Wordmark = ({
  color,
  size = 36,
}: {
  color?: string;
  size?: number;
}) => {
  const t = useTokens();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
      <AppMark size={size} radius={size / 3} />
      <T v="h3" color={color ?? t.text} style={{fontSize: 22, lineHeight: 26}}>
        trakio
      </T>
    </View>
  );
};
