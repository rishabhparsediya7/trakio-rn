import {Platform, TextStyle} from 'react-native';

/**
 * Bricolage Grotesque for big numbers and headings, Figtree for everything
 * else. Android picks a font by file name, so each weight is its own family.
 */
const family = (name: string, weight: TextStyle['fontWeight']) =>
  Platform.OS === 'android'
    ? {fontFamily: name}
    : {fontFamily: name.split('-')[0], fontWeight: weight};

export const font = {
  display: family('BricolageGrotesque-Bold', '700'),
  displaySemi: family('BricolageGrotesque-SemiBold', '600'),
  medium: family('Figtree-Medium', '500'),
  semi: family('Figtree-SemiBold', '600'),
  bold: family('Figtree-Bold', '700'),
};

/** The type scale: 64, 40, 28, 20, 16, 14. */
export const type = {
  hero: {...font.display, fontSize: 64, lineHeight: 66, letterSpacing: -2},
  h1: {...font.display, fontSize: 40, lineHeight: 44, letterSpacing: -1},
  h2: {...font.display, fontSize: 28, lineHeight: 33, letterSpacing: -0.5},
  h3: {...font.display, fontSize: 20, lineHeight: 25},
  title: {...font.bold, fontSize: 20, lineHeight: 26},
  body: {...font.medium, fontSize: 16, lineHeight: 21},
  bodySemi: {...font.semi, fontSize: 16, lineHeight: 21},
  bodyBold: {...font.bold, fontSize: 16, lineHeight: 21},
  label: {...font.medium, fontSize: 14, lineHeight: 18},
  labelSemi: {...font.semi, fontSize: 14, lineHeight: 18},
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
