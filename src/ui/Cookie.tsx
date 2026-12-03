import React from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';
import Svg, {ClipPath, Defs, Image as SvgImage, Path} from 'react-native-svg';
import {useAuth} from '../providers/AuthProvider';
import {font} from '../theme/type';
import {initials} from './format';
import {cookiePath, shapeFor} from './shapes';
import {T} from './Text';

/** A cookie-shaped tile with anything centred on it. */
export const Cookie = ({
  path,
  size,
  fill,
  ring,
  children,
  style,
}: {
  path: string;
  size: number;
  fill: string;
  ring?: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => (
  <View
    style={[
      {
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      },
      style,
    ]}>
    <Svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{position: 'absolute'}}>
      <Path d={path} fill={fill} stroke={ring} strokeWidth={ring ? 7 : 0} />
    </Svg>
    {children}
  </View>
);

/** Your own shape: the same eight soft scallops everywhere, as in the design. */
export const ME_SHAPE = cookiePath(8, 3);

/**
 * Only pictures people upload in Trakio are shown. The picture Google gives
 * every account (often just a letter on a colour) would hide the cookie.
 */
const usablePhoto = (photo?: string | null) =>
  photo && !/googleusercontent\.com|gravatar\.com/i.test(photo) ? photo : null;

/**
 * A person: their cookie with initials, or their uploaded photo cut to the
 * same cookie. You always get ME_SHAPE.
 */
export const Avatar = ({
  id,
  name,
  photo,
  size = 48,
  fill,
  ink,
  ring,
  textSize,
  style,
}: {
  id: string;
  name: string;
  photo?: string | null;
  size?: number;
  fill: string;
  ink: string;
  ring?: string;
  textSize?: number;
  style?: StyleProp<ViewStyle>;
}) => {
  const {user} = useAuth();
  const path = id && id === user.userId ? ME_SHAPE : shapeFor(id);
  const picture = usablePhoto(photo);
  if (picture) {
    const clip = `clip-${id}-${size}`;
    return (
      <View style={[{width: size, height: size}, style]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <ClipPath id={clip}>
              <Path d={path} />
            </ClipPath>
          </Defs>
          {ring ? (
            <Path d={path} fill={fill} stroke={ring} strokeWidth={7} />
          ) : null}
          <SvgImage
            href={{uri: picture}}
            x={0}
            y={0}
            width={100}
            height={100}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clip})`}
          />
        </Svg>
      </View>
    );
  }
  const fontSize = textSize ?? Math.max(12, Math.round(size * 0.3));
  return (
    <Cookie path={path} size={size} fill={fill} ring={ring} style={style}>
      <T
        style={[
          fontSize >= 24 ? font.display : font.bold,
          {fontSize, lineHeight: fontSize * 1.2, color: ink},
        ]}>
        {initials(name)}
      </T>
    </Cookie>
  );
};
