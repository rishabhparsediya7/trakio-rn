import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {useColorScheme} from 'react-native';
import {ThemeName, ThemeTokens, themes} from '../theme/themes';

/** 'system' follows the phone; anything else is a theme name. */
export type ThemePreference = 'system' | ThemeName;

type ThemeContextType = {
  /** The theme in use right now. */
  theme: ThemeName;
  /** Its colours. */
  t: ThemeTokens;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  /** Kept for older screens; same as setPreference. */
  toggleTheme: (theme: ThemePreference | null | undefined) => void;
};

const STORAGE_KEY = 'themePreference';

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  t: themes.light,
  preference: 'system',
  setPreference: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider = ({children}: {children: React.ReactNode}) => {
  const phone = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(saved => {
      if (saved === 'system' || (saved && saved in themes)) {
        setPreferenceState(saved as ThemePreference);
      }
    });
  }, []);

  const value = useMemo(() => {
    const theme: ThemeName =
      preference === 'system'
        ? phone === 'dark'
          ? 'dark'
          : 'light'
        : preference;
    const setPreference = (next: ThemePreference) => {
      setPreferenceState(next);
      AsyncStorage.setItem(STORAGE_KEY, next);
    };
    return {
      theme,
      t: themes[theme],
      preference,
      setPreference,
      toggleTheme: (next: ThemePreference | null | undefined) =>
        setPreference(next ?? 'system'),
    };
  }, [phone, preference]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

/** The current theme's colours. */
export const useTokens = () => useContext(ThemeContext).t;
