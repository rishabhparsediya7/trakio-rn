import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import Icons from '@atoms/icons';
import {useTokens} from '../../providers/ThemeContext';
import {type} from '../../theme/type';
import {Cookie, Icon, IconButton, T, Tap, cookiePath} from '../../ui';

/* ------------------------------------------------------------------ icons */

const PATHS = {
  mail: 'M3.5 6h17v12h-17zM3.5 6.5 12 13l8.5-6.5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  eye: 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff:
    'M4 4l16 16M10.6 6.1c.5-.1.9-.1 1.4-.1 6 0 9.5 6 9.5 6a17 17 0 0 1-2.6 3.3M6.6 7.4A16.5 16.5 0 0 0 2.5 12s3.5 6 9.5 6c1.7 0 3.1-.4 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
} as const;

/** The few line icons only the signed-out screens use. */
export const AuthIcon = ({
  name,
  size = 22,
  color,
  weight = 2.1,
}: {
  name: keyof typeof PATHS;
  size?: number;
  color: string;
  weight?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d={PATHS[name]}
      stroke={color}
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/* ------------------------------------------------------------------- page */

/** Lets a field ask the page to scroll it above the keyboard. */
const RevealContext = createContext<() => void>(() => {});

/**
 * A signed-out screen: theme background, a back button row, and a column that
 * scrolls. Android doesn't resize the window for the keyboard (the app uses
 * adjustNothing), so the page makes room itself and keeps the field in view.
 */
export const AuthPage = ({
  children,
  onBack,
  right,
}: {
  children: React.ReactNode;
  onBack?: () => void;
  right?: React.ReactNode;
}) => {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const viewport = useRef(0);
  // Start from the keyboard that is already open, as when a code screen
  // follows a form: no show event comes for it.
  const [keyboard, setKeyboard] = useState(() =>
    Platform.OS === 'android' && Keyboard.isVisible()
      ? Keyboard.metrics()?.height ?? 0
      : 0,
  );

  const reveal = useCallback(() => {
    setTimeout(() => {
      const input = TextInput.State.currentlyFocusedInput() as any;
      const inner = (scroll.current as any)?.getInnerViewRef?.();
      if (!input || !inner) {
        return;
      }
      input.measureLayout(
        inner,
        (_x: number, y: number, _w: number, h: number) =>
          scroll.current?.scrollTo({
            y: Math.max(0, y - (viewport.current - h) / 2),
            animated: true,
          }),
        () => {},
      );
    }, 120);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboard(e.endCoordinates.height);
      reveal();
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [reveal]);

  return (
    <RevealContext.Provider value={reveal}>
      <StatusBar
        barStyle={t.dark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: t.bg,
          paddingBottom: Math.max(0, keyboard - insets.bottom),
        }}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onLayout={e => (viewport.current = e.nativeEvent.layout.height)}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 16,
            paddingBottom: 24,
            gap: 14,
          }}>
          {onBack || right ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                minHeight: 48,
              }}>
              {onBack ? (
                <IconButton icon="back" label="Back" onPress={onBack} />
              ) : (
                <View />
              )}
              {right}
            </View>
          ) : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </RevealContext.Provider>
  );
};

/** The big title and the line under it. */
export const Heading = ({
  title,
  sub,
}: {
  title: string;
  sub?: React.ReactNode;
}) => {
  const t = useTokens();
  return (
    <View style={{gap: 6}}>
      <T
        v="h1"
        accessibilityRole="header"
        style={{fontSize: 38, lineHeight: 42}}>
        {title}
      </T>
      {sub ? (
        <T v="body" color={t.muted}>
          {sub}
        </T>
      ) : null}
    </View>
  );
};

/** A cookie with an icon on it, above a heading. */
export const HeadingArt = ({icon}: {icon: keyof typeof PATHS}) => {
  const t = useTokens();
  return (
    <Cookie path={cookiePath(8, 4)} size={84} fill={t.brandC}>
      <AuthIcon name={icon} color={t.onBrandC} size={34} weight={2.2} />
    </Cookie>
  );
};

/* ----------------------------------------------------------------- fields */

/**
 * A rounded field whose label sits inside it and moves up once you type.
 * Errors show under the field in the owe colour; passwords get an eye.
 */
export const AuthField = ({
  label,
  error,
  secret,
  value,
  inputRef,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  secret?: boolean;
  inputRef?: React.RefObject<TextInput | null>;
}) => {
  const t = useTokens();
  const reveal = useContext(RevealContext);
  const own = useRef<TextInput>(null);
  const ref = inputRef ?? own;
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(true);
  const raised = focus || !!value;
  const ink = error ? t.owe : focus ? t.brand : t.muted;
  return (
    <View style={{gap: 6}}>
      <Pressable
        onPress={() => ref.current?.focus()}
        accessible={false}
        style={{
          height: 64,
          paddingLeft: 20,
          paddingRight: secret ? 8 : 20,
          borderRadius: 22,
          backgroundColor: t.surface2,
          borderWidth: 2,
          borderColor: error ? t.owe : focus ? t.brand : 'transparent',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}>
        <View style={{flex: 1, justifyContent: 'center'}}>
          {raised ? (
            <T v="labelSemi" color={ink} style={{fontSize: 12, lineHeight: 15}}>
              {label}
            </T>
          ) : null}
          <TextInput
            ref={ref}
            value={value}
            accessibilityLabel={label}
            placeholder={raised ? undefined : label}
            placeholderTextColor={t.muted}
            selectionColor={t.brand}
            cursorColor={t.brand}
            secureTextEntry={secret && hidden}
            autoCorrect={false}
            onFocus={e => {
              setFocus(true);
              reveal();
              onFocus?.(e);
            }}
            onBlur={e => {
              setFocus(false);
              onBlur?.(e);
            }}
            {...props}
            style={[
              type.body,
              {color: t.text, padding: 0, height: raised ? 24 : 44},
            ]}
          />
        </View>
        {secret ? (
          <Tap
            onPress={() => setHidden(h => !h)}
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <AuthIcon name={hidden ? 'eye' : 'eyeOff'} color={t.muted} />
          </Tap>
        ) : null}
      </Pressable>
      {error ? (
        <T v="label" color={t.owe} style={{paddingHorizontal: 8}}>
          {error}
        </T>
      ) : null}
    </View>
  );
};

/** The password rules, checked as you type. */
export const passwordChecks = (password: string) => ({
  length: password.length >= 8 && password.length <= 16,
  cases: /[a-z]/.test(password) && /[A-Z]/.test(password),
  number: /\d/.test(password),
  symbol: /[!@#$%^&*]/.test(password),
  // Only these characters are allowed at all.
  allowed: /^[A-Za-z\d!@#$%^&*]*$/.test(password),
});

export const passwordOk = (password: string) =>
  Object.values(passwordChecks(password)).every(Boolean);

/** Chips that turn teal as each rule is met. */
export const PasswordRules = ({password}: {password: string}) => {
  const t = useTokens();
  const c = passwordChecks(password);
  const rules: [string, boolean][] = [
    ['8–16 characters', c.length],
    ['Upper and lower case', c.cases],
    ['A number', c.number],
    ['A symbol like ! @ # $', c.symbol],
  ];
  return (
    <View style={{gap: 6}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
        {rules.map(([text, ok]) => (
          <View
            key={text}
            accessibilityLabel={`${text}, ${ok ? 'done' : 'not yet'}`}
            style={{
              height: 32,
              paddingLeft: ok ? 8 : 12,
              paddingRight: 12,
              borderRadius: 16,
              backgroundColor: ok ? t.owedC : t.surface2,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}>
            {ok ? (
              <Icon name="check" color={t.onOwedC} size={16} weight={2.8} />
            ) : null}
            <T
              v="labelSemi"
              color={ok ? t.onOwedC : t.muted}
              style={{fontSize: 13}}>
              {text}
            </T>
          </View>
        ))}
      </View>
      {!c.allowed ? (
        <T v="label" color={t.owe} style={{paddingHorizontal: 8}}>
          Use only letters, numbers and ! @ # $ % ^ & *
        </T>
      ) : null}
    </View>
  );
};

/**
 * Six boxes over one hidden field, so pasting or autofilling a code fills
 * them all at once. Tapping anywhere on the boxes opens the keyboard.
 */
export const CodeBoxes = ({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (code: string) => void;
  error?: boolean;
}) => {
  const t = useTokens();
  const reveal = useContext(RevealContext);
  const input = useRef<TextInput>(null);
  const [focus, setFocus] = useState(true);
  return (
    <Pressable
      onPress={() => input.current?.focus()}
      accessibilityLabel={`Code, ${value.length} of 6 digits`}
      style={{flexDirection: 'row', gap: 8}}>
      {Array.from({length: 6}, (_, i) => {
        const here =
          focus && (i === value.length || (i === 5 && value.length === 6));
        return (
          <View
            key={i}
            style={{
              flex: 1,
              height: 68,
              borderRadius: 20,
              backgroundColor: t.surface2,
              borderWidth: 2,
              borderColor: error ? t.owe : here ? t.brand : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <T v="h2" style={{fontSize: 30, lineHeight: 36}}>
              {value[i] ?? ''}
            </T>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={text => onChange(text.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        autoFocus
        caretHidden
        onFocus={() => {
          setFocus(true);
          reveal();
        }}
        onBlur={() => setFocus(false)}
        style={{position: 'absolute', opacity: 0, width: 1, height: 1}}
      />
    </Pressable>
  );
};

/* ---------------------------------------------------------------- buttons */

export const GoogleButton = ({
  onPress,
  loading,
}: {
  onPress: () => void;
  loading?: boolean;
}) => {
  const t = useTokens();
  return (
    <Tap
      onPress={onPress}
      disabled={loading}
      accessibilityLabel="Continue with Google"
      style={{
        height: 60,
        borderRadius: 26,
        backgroundColor: t.surface,
        borderWidth: 1.5,
        borderColor: t.line,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
      }}>
      {loading ? (
        <ActivityIndicator color={t.text} />
      ) : (
        <>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icons.GoogleIcon width={20} height={20} />
          </View>
          <T v="bodySemi">Continue with Google</T>
        </>
      )}
    </Tap>
  );
};

/** A thin line with a word in the middle. */
export const OrLine = ({label}: {label: string}) => {
  const t = useTokens();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
      <View style={{flex: 1, height: 1.5, backgroundColor: t.line}} />
      <T v="labelSemi" color={t.muted}>
        {label}
      </T>
      <View style={{flex: 1, height: 1.5, backgroundColor: t.line}} />
    </View>
  );
};

/** "New to Trakio? Create an account" at the bottom of a screen. */
export const FootLink = ({
  text,
  link,
  onPress,
}: {
  text: string;
  link: string;
  onPress: () => void;
}) => {
  const t = useTokens();
  // A plain Pressable: Tap's growing inner view would take the page's free
  // space when the button has no fixed height.
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={link}
      hitSlop={8}
      style={({pressed}) => ({
        alignSelf: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        opacity: pressed ? 0.6 : 1,
      })}>
      <T v="body" color={t.muted} style={{textAlign: 'center'}}>
        {text}{' '}
        <T v="bodyBold" color={t.brand}>
          {link}
        </T>
      </T>
    </Pressable>
  );
};

/** A text-only button, like "Forgot password?". */
export const TextButton = ({
  label,
  onPress,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: object;
}) => {
  const t = useTokens();
  // A plain Pressable, for the same reason as FootLink.
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: !!disabled}}
      hitSlop={8}
      style={({pressed}) => [
        {paddingVertical: 8, paddingHorizontal: 6, opacity: pressed ? 0.6 : 1},
        style,
      ]}>
      <T v="bodyBold" color={disabled ? t.muted : t.brand}>
        {label}
      </T>
    </Pressable>
  );
};

/** A message for the whole form, such as a failed Google sign-in. */
export const FormError = ({text}: {text?: string}) => {
  const t = useTokens();
  return text ? (
    <T v="label" color={t.owe} style={{paddingHorizontal: 8}}>
      {text}
    </T>
  ) : null;
};

/** The error text from an axios failure or an API answer. */
export const apiMessage = (error: any, fallback: string): string =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;
