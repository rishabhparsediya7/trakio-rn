export type AppTheme = {
  // Base Colors
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  placeholder: string;

  // Borders
  border: string;
  borderLight: string;

  // Primary / Accent Colors
  primary: string;
  primaryLight: string;
  secondary: string;
  secondaryLight: string;

  // Status / Feedback Colors
  success: string;
  warning: string;
  error: string;
  info: string;

  // Domain semantics (split balances) — reserved meaning, do not reuse for brand
  positive: string; // you are owed / net positive
  negative: string; // you owe / net negative
  accent: string; // amber highlight / tertiary action

  // Buttons
  buttonBackground: string;
  buttonPrimaryBackground: string;
  buttonText: string;
  buttonTextPrimary: string;
  buttonTextSecondary: string;
  buttonBorder: string;

  // Inputs
  inputBackground: string;
  inputText: string;
  inputBorder: string;
  inputFocusBorder: string;

  // Modals / Overlays
  overlay: string;
  modalBackground: string;

  // Tabs / Navigation
  tabBarBackground: string;
  tabBarIconActive: string;
  tabBarIconInactive: string;

  // Misc
  shadowColor: string;
  cardBackground: string;
  rippleColor: string;

  // System
  isDark: boolean;

  senderBackground: string;
  receiverBackground: string;

  senderText: string;
  receiverText: string;

  // Chat specific
  chatDateHeaderBackground: string;
  chatDateHeaderText: string;

  // Gradients
  gradientPrimary: string[];
  gradientAccent: string[];
};

import {ThemeTokens, themes} from '../theme/themes';

/**
 * The older colour names, filled from the new theme tokens so screens that
 * still use them get the same palette. New code uses useTokens() instead.
 */
const fromTokens = (t: ThemeTokens): AppTheme => ({
  background: t.bg,
  surface: t.surface2,
  text: t.text,
  mutedText: t.muted,
  placeholder: t.muted,

  border: t.line,
  borderLight: t.surface2,

  primary: t.brand,
  primaryLight: t.brandC,
  secondary: t.moneyC,
  secondaryLight: t.moneyC,

  success: t.owed,
  warning: t.owe,
  error: t.owe,
  info: t.brand,

  positive: t.owed,
  negative: t.owe,
  accent: t.owe,

  buttonBackground: t.brand,
  buttonPrimaryBackground: t.brand,
  buttonText: t.text,
  buttonTextPrimary: t.onBrand,
  buttonTextSecondary: t.onBrand,
  buttonBorder: t.brand,

  inputBackground: t.surface2,
  inputText: t.text,
  inputBorder: t.line,
  inputFocusBorder: t.brand,

  overlay: t.scrim,
  modalBackground: t.surface,

  tabBarBackground: t.surface,
  tabBarIconActive: t.onBrandC,
  tabBarIconInactive: t.muted,

  shadowColor: t.shadow,
  cardBackground: t.surface,
  rippleColor: t.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',

  isDark: t.dark,

  senderBackground: t.brand,
  receiverBackground: t.surface,

  senderText: t.onBrand,
  receiverText: t.text,

  chatDateHeaderBackground: t.surface2,
  chatDateHeaderText: t.muted,

  gradientPrimary: [t.brand, t.brand],
  gradientAccent: [t.brandC, t.brandC],
});

export const lightTheme: AppTheme = fromTokens(themes.light);
export const darkTheme: AppTheme = fromTokens(themes.dark);
