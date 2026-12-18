import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {type} from '../theme/type';
import {Icon, IconName} from './Icon';
import {Tap} from './Tap';
import {T} from './Text';

type Tone = 'brand' | 'tonal' | 'plain' | 'money' | 'owe' | 'owed' | 'danger';

/** Big rounded buttons. `tone` picks the colour by job. */
export const Button = ({
  label,
  onPress,
  tone = 'brand',
  icon,
  disabled,
  loading,
  height = 60,
  style,
  lift,
}: {
  label: string;
  onPress?: () => void;
  tone?: Tone;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
  lift?: boolean;
}) => {
  const t = useTokens();
  const colors: Record<Tone, [string, string]> = {
    brand: [t.brand, t.onBrand],
    tonal: [t.brandC, t.onBrandC],
    plain: [t.surface2, t.text],
    money: [t.money, t.onMoney],
    owe: [t.oweC, t.onOweC],
    owed: [t.owedC, t.onOwedC],
    danger: [t.surface2, t.owe],
  };
  const [bg, fg] = disabled ? [t.surface2, t.muted] : colors[tone];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={label}
      style={[
        {
          height,
          borderRadius: height >= 60 ? 26 : 22,
          backgroundColor: bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingHorizontal: 20,
        },
        lift && {
          shadowColor: t.shadow,
          shadowOpacity: 0.16,
          shadowRadius: 15,
          shadowOffset: {width: 0, height: 10},
          elevation: 6,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} color={fg} size={22} weight={2.4} /> : null}
          <T v="bodyBold" color={fg}>
            {label}
          </T>
        </>
      )}
    </Tap>
  );
};

/**
 * The compact button at the end of a list row (Add, Accept, Cancel).
 * `outline` is for the quiet actions that undo something.
 */
export const SmallButton = ({
  label,
  onPress,
  tone = 'tonal',
  icon,
  loading,
  grow,
}: {
  label: string;
  onPress?: () => void;
  tone?: 'brand' | 'tonal' | 'plain' | 'outline';
  icon?: IconName;
  loading?: boolean;
  grow?: boolean;
}) => {
  const t = useTokens();
  const [bg, fg] = {
    brand: [t.brand, t.onBrand],
    tonal: [t.brandC, t.onBrandC],
    plain: [t.surface2, t.text],
    outline: ['transparent', t.text],
  }[tone];
  return (
    <Tap
      onPress={onPress}
      disabled={loading}
      accessibilityLabel={label}
      style={{
        height: 44,
        flexGrow: grow ? 1 : 0,
        flexShrink: 0,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: bg,
        borderWidth: tone === 'outline' ? 1.5 : 0,
        borderColor: t.line,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}>
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon ? <Icon name={icon} color={fg} size={16} weight={2.8} /> : null}
          <T v="labelSemi" color={fg} numberOfLines={1}>
            {label}
          </T>
        </>
      )}
    </Tap>
  );
};

/** A row of buttons that share the width. */
export const ButtonRow = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => (
  <View style={[{flexDirection: 'row', gap: 8}, style]}>
    {React.Children.map(children, child =>
      child ? <View style={{flex: 1}}>{child}</View> : null,
    )}
  </View>
);

/** The 48pt square buttons in headers (back, close, settings). */
export const IconButton = ({
  icon,
  onPress,
  label,
  tone = 'plain',
  size = 48,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  tone?: 'plain' | 'tonal' | 'ghost';
  size?: number;
}) => {
  const t = useTokens();
  const [bg, fg] =
    tone === 'tonal'
      ? [t.brandC, t.onBrandC]
      : tone === 'ghost'
      ? ['transparent', t.text]
      : [t.surface2, t.text];
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={6}
      style={{
        width: size,
        height: size,
        borderRadius: size >= 52 ? 20 : 18,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={icon} color={fg} size={22} weight={2.3} />
    </Tap>
  );
};

/**
 * Pills where the chosen one is filled and rounder. `grow` gives each pill a
 * share of the width; without it they share it equally.
 */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  height = 48,
  fill,
  ink,
  scroll,
}: {
  options: {key: K; label: string; grow?: number; icon?: IconName}[];
  value: K | null;
  onChange: (key: K) => void;
  height?: number;
  fill?: string;
  ink?: string;
  scroll?: boolean;
}) {
  const t = useTokens();
  return (
    <View style={{flexDirection: 'row', gap: 6}}>
      {options.map(o => {
        const on = o.key === value;
        return (
          <View key={o.key} style={scroll ? undefined : {flex: o.grow ?? 1}}>
            <Tap
              onPress={() => onChange(o.key)}
              accessibilityState={{selected: on}}
              accessibilityLabel={o.label}
              style={{
                height,
                paddingHorizontal: scroll ? 16 : 6,
                borderRadius: on ? 24 : 14,
                backgroundColor: on ? fill ?? t.brand : t.surface2,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 8,
              }}>
              {o.icon ? (
                <Icon
                  name={o.icon}
                  size={20}
                  color={on ? ink ?? t.onBrand : t.text}
                />
              ) : null}
              <T
                v="labelSemi"
                numberOfLines={1}
                color={on ? ink ?? t.onBrand : t.text}>
                {o.label}
              </T>
            </Tap>
          </View>
        );
      })}
    </View>
  );
}

/** On/off switch drawn like the prototype's. `money` is for My money. */
export const Toggle = ({on, money}: {on: boolean; money?: boolean}) => {
  const t = useTokens();
  // Sits on a grey panel in My money, so the off state needs its own grey.
  const [fill, ink] = money ? [t.money, t.onMoney] : [t.brand, t.onBrand];
  return (
    <View
      style={{
        width: 56,
        height: 32,
        padding: 4,
        borderRadius: 16,
        backgroundColor: on ? fill : money ? t.line : t.surface2,
        alignItems: on ? 'flex-end' : 'flex-start',
      }}>
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: on ? ink : t.muted,
        }}
      />
    </View>
  );
};

/** A row with a title, a hint underneath and a switch or chevron. */
export const SettingRow = ({
  title,
  hint,
  onPress,
  toggle,
  tone,
  first = true,
  money,
}: {
  title: string;
  hint?: string;
  onPress?: () => void;
  toggle?: boolean;
  money?: boolean;
  tone?: string;
  first?: boolean;
}) => {
  const t = useTokens();
  return (
    <Tap
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole={toggle === undefined ? 'button' : 'switch'}
      accessibilityState={toggle === undefined ? undefined : {checked: toggle}}
      style={{
        minHeight: 68,
        paddingHorizontal: 20,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.line,
      }}>
      <View style={{flex: 1, gap: 2}}>
        <T v="bodySemi" color={tone}>
          {title}
        </T>
        {hint ? (
          <T v="label" color={t.muted}>
            {hint}
          </T>
        ) : null}
      </View>
      {toggle === undefined ? (
        <Icon name="chevron" size={20} color={t.muted} />
      ) : (
        <Toggle on={toggle} money={money} />
      )}
    </Tap>
  );
};

/** The rounded search field. */
export const SearchField = ({
  icon = 'search',
  style,
  ...props
}: TextInputProps & {icon?: IconName; style?: StyleProp<ViewStyle>}) => {
  const t = useTokens();
  return (
    <View
      style={[
        {
          height: 56,
          paddingHorizontal: 20,
          borderRadius: 28,
          backgroundColor: t.surface2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        },
        style,
      ]}>
      <Icon name={icon} color={t.muted} size={22} weight={2.2} />
      <TextInput
        placeholderTextColor={t.muted}
        autoCorrect={false}
        {...props}
        style={[type.body, {flex: 1, height: 48, color: t.text, padding: 0}]}
      />
    </View>
  );
};

/** A plain rounded input. */
export const Field = ({
  style,
  ...props
}: TextInputProps & {style?: StyleProp<ViewStyle>}) => {
  const t = useTokens();
  return (
    <View
      style={[
        {
          height: 60,
          paddingHorizontal: 22,
          borderRadius: 24,
          backgroundColor: t.surface2,
          justifyContent: 'center',
        },
        style,
      ]}>
      <TextInput
        placeholderTextColor={t.muted}
        {...props}
        style={[type.body, {color: t.text, padding: 0}]}
      />
    </View>
  );
};

/** A white rounded card that holds rows. */
export const Card = ({
  children,
  style,
  padded,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) => {
  const t = useTokens();
  return (
    <View
      style={[
        {borderRadius: 28, backgroundColor: t.surface, overflow: 'hidden'},
        padded && {padding: 20, gap: 14},
        style,
      ]}>
      {children}
    </View>
  );
};

/** Small grey heading above a card. */
export const SectionLabel = ({children}: {children: React.ReactNode}) => {
  const t = useTokens();
  return (
    <T
      v="bodySemi"
      color={t.muted}
      style={{paddingHorizontal: 4, paddingTop: 4}}>
      {children}
    </T>
  );
};

/** Centred message for empty lists. */
export const Empty = ({title, hint}: {title: string; hint?: string}) => {
  const t = useTokens();
  return (
    <View style={{padding: 32, alignItems: 'center', gap: 6}}>
      <T v="h2" style={{textAlign: 'center'}}>
        {title}
      </T>
      {hint ? (
        <T v="body" color={t.muted} style={{textAlign: 'center'}}>
          {hint}
        </T>
      ) : null}
    </View>
  );
};

export const Loading = () => {
  const t = useTokens();
  return (
    <View style={{padding: 40, alignItems: 'center'}}>
      <ActivityIndicator color={t.brand} />
    </View>
  );
};
