import {Platform} from 'react-native';

// Older weight names, now drawn from Figtree (the app's text font).
export const fonts = {
  black: Platform.select({ios: 'Figtree', android: 'Figtree-Bold'}),
  default: Platform.select({ios: 'Figtree', android: 'Figtree-Medium'}),
  bold: Platform.select({ios: 'Figtree', android: 'Figtree-Bold'}),
  medium: Platform.select({ios: 'Figtree', android: 'Figtree-Medium'}),
  light: Platform.select({ios: 'Figtree', android: 'Figtree-Medium'}),
  extraBold: Platform.select({ios: 'Figtree', android: 'Figtree-Bold'}),
  thin: Platform.select({ios: 'Figtree', android: 'Figtree-Medium'}),
  extraLight: Platform.select({ios: 'Figtree', android: 'Figtree-Medium'}),
  semiBold: Platform.select({ios: 'Figtree', android: 'Figtree-SemiBold'}),
};

export const commonStyles = {
  textDefault: {
    fontFamily: fonts.default,
  },
  textBold: {
    fontFamily: fonts.bold,
  },
  textMedium: {
    fontFamily: fonts.medium,
  },
  textLight: {
    fontFamily: fonts.light,
  },
  textExtraBold: {
    fontFamily: fonts.extraBold,
  },
  textThin: {
    fontFamily: fonts.thin,
  },
  textExtraLight: {
    fontFamily: fonts.extraLight,
  },
  textSemiBold: {
    fontFamily: fonts.semiBold,
  },
};
