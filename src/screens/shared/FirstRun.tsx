import React, {useState} from 'react';
import {TextInput, useWindowDimensions, View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi from '../../services/friendsApi';
import {font, type} from '../../theme/type';
import {Cookie, Icon, IconName, T, Tap, cookiePath, useSnack} from '../../ui';

const STARTER_SHAPES = [cookiePath(9, 4), cookiePath(6, 5), cookiePath(12, 3)];
const STEP_SHAPES = [cookiePath(7, 3), cookiePath(8, 3), cookiePath(9, 3)];

const STEPS = [
  ['Add what you paid', 'A dinner, a cab, the rent'],
  ['We work out who owes whom', 'Equally, by amount, or by shares'],
  ['Settle up in any app', 'Then slide to mark it paid'],
];

/**
 * Home before the first split: a welcome, three big cookies to start from,
 * and how Trakio works in three lines.
 */
export const FirstRunHome = ({
  name,
  settled = false,
  onSplit,
  onGroup,
  onFriend,
}: {
  name: string;
  settled?: boolean;
  onSplit: () => void;
  onGroup: () => void;
  onFriend: () => void;
}) => {
  const t = useTokens();
  const {width} = useWindowDimensions();
  const scale = (width - 40) / 350;
  // Positions on the design's 350 by 300 grid.
  const starters: {
    x: number;
    y: number;
    size: number;
    fill: string;
    ink: string;
    label: string;
    sub: string;
    icon: IconName;
    go: () => void;
  }[] = [
    {
      x: 0,
      y: 6,
      size: 196,
      fill: t.brand,
      ink: t.onBrand,
      label: 'Split a bill',
      sub: 'With anyone',
      icon: 'plus',
      go: onSplit,
    },
    {
      x: 196,
      y: 0,
      size: 150,
      fill: t.owedC,
      ink: t.onOwedC,
      label: 'Start a group',
      sub: 'Trip, flat, team',
      icon: 'trip',
      go: onGroup,
    },
    {
      x: 160,
      y: 150,
      size: 150,
      fill: t.oweC,
      ink: t.onOweC,
      label: 'Add a friend',
      sub: 'By email',
      icon: 'friends',
      go: onFriend,
    },
  ];
  return (
    <>
      <View style={{paddingTop: 6, gap: 4}}>
        <T v="body" color={t.muted}>
          {settled ? 'Nobody owes anybody' : `Hi ${name}, welcome to Trakio`}
        </T>
        <T v="h1">{settled ? 'All settled up' : <>Split a bill.{'\n'}We do the maths.</>}</T>
      </View>
      <View style={{width: 350 * scale, height: 300 * scale, marginTop: 8}}>
        {starters.map((s, i) => {
          const size = s.size * scale;
          const big = i === 0;
          return (
            <Tap
              key={s.label}
              accessibilityLabel={s.label}
              onPress={s.go}
              style={{
                position: 'absolute',
                left: s.x * scale,
                top: s.y * scale,
                width: size,
                height: size,
              }}>
              <Cookie
                path={STARTER_SHAPES[i]}
                size={size}
                fill={s.fill}
                style={{position: 'absolute'}}
              />
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}>
                <Icon
                  name={s.icon}
                  color={s.ink}
                  size={big ? 30 : 24}
                  weight={2.4}
                />
                <T
                  style={[
                    font.bold,
                    {
                      fontSize: big ? 20 : 16,
                      lineHeight: big ? 24 : 20,
                      color: s.ink,
                    },
                  ]}>
                  {s.label}
                </T>
                <T v="label" color={s.ink}>
                  {s.sub}
                </T>
              </View>
            </Tap>
          );
        })}
      </View>
      <View
        style={{
          marginTop: 8,
          paddingHorizontal: 20,
          paddingVertical: 6,
          borderRadius: 28,
          backgroundColor: t.surface,
        }}>
        {STEPS.map(([title, sub], i) => (
          <View
            key={title}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              minHeight: 66,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: t.line,
            }}>
            <Cookie path={STEP_SHAPES[i]} size={38} fill={t.brandC}>
              <T
                style={[
                  font.display,
                  {fontSize: 16, lineHeight: 20, color: t.onBrandC},
                ]}>
                {i + 1}
              </T>
            </Cookie>
            <View style={{flex: 1, gap: 1}}>
              <T v="bodySemi">{title}</T>
              <T v="label" color={t.muted}>
                {sub}
              </T>
            </View>
          </View>
        ))}
      </View>
    </>
  );
};

/** Grey placeholder rows behind an empty list. */
export const GhostRows = ({count = 3}: {count?: number}) => {
  const t = useTokens();
  const widths = [
    ['70%', '40%'],
    ['55%', '30%'],
    ['80%', '45%'],
  ];
  return (
    <View style={{gap: 10, opacity: 0.55}}>
      {widths.slice(0, count).map(([a, b], i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingVertical: 16,
            paddingHorizontal: 18,
            borderRadius: 24,
            backgroundColor: t.surface,
          }}>
          <Cookie path={STARTER_SHAPES[i % 3]} size={48} fill={t.surface2} />
          <View style={{flex: 1, gap: 8}}>
            <View
              style={{
                width: a as any,
                height: 12,
                borderRadius: 6,
                backgroundColor: t.surface2,
              }}
            />
            <View
              style={{
                width: b as any,
                height: 10,
                borderRadius: 5,
                backgroundColor: t.surface2,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
};

const GHOST_SHAPES = [
  cookiePath(9, 4),
  cookiePath(4, 7),
  cookiePath(12, 3),
  cookiePath(6, 5),
];

/**
 * Friends with nobody in it yet: invite someone by email right here. They
 * become an invited person you can split with straight away.
 */
export const InviteCard = ({
  onDone,
  onSearch,
}: {
  onDone: () => void;
  onSearch: () => void;
}) => {
  const t = useTokens();
  const say = useSnack();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const invite = async () => {
    if (!valid) {
      return;
    }
    setBusy(true);
    try {
      const {person, result} = await friendsApi.invite(email.trim());
      say(
        result === 'invited'
          ? `Invite sent to ${email.trim()}`
          : result === 'friend'
          ? `You and ${person.firstName} are friends now`
          : `${person.firstName} is on Trakio. Request sent.`,
      );
      setEmail('');
      onDone();
    } catch (e) {
      say(errorText(e, 'Could not invite them'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <View
        style={{
          paddingVertical: 24,
          paddingHorizontal: 22,
          borderRadius: 32,
          backgroundColor: t.brandC,
          gap: 14,
        }}>
        <View style={{flexDirection: 'row', height: 72}}>
          {['A', 'B', 'C', '+'].map((ini, i) => (
            <View key={ini} style={{marginLeft: i ? -14 : 0}}>
              <Cookie
                path={GHOST_SHAPES[i]}
                size={72}
                fill={i === 3 ? t.brand : t.surface}
                ring={t.brandC}>
                <T
                  style={[
                    font.display,
                    {
                      fontSize: 20,
                      lineHeight: 24,
                      color: i === 3 ? t.onBrand : t.muted,
                    },
                  ]}>
                  {ini}
                </T>
              </Cookie>
            </View>
          ))}
        </View>
        <View style={{gap: 6}}>
          <T v="h2" color={t.onBrandC}>
            Invite someone to split
          </T>
          <T v="body" color={t.onBrandC}>
            If they haven’t joined, you can record expenses after inviting them.
            They’ll review them when they sign up.
          </T>
        </View>
        <View style={{flexDirection: 'row', gap: 6}}>
          <TextInput
            accessibilityLabel="Their email"
            placeholder="Their email"
            placeholderTextColor={t.muted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            onSubmitEditing={invite}
            style={[
              type.body,
              {
                flex: 1,
                height: 56,
                paddingHorizontal: 18,
                borderRadius: 22,
                backgroundColor: t.surface,
                color: t.text,
              },
            ]}
          />
          <Tap
            onPress={invite}
            disabled={!valid || busy}
            style={{
              height: 56,
              paddingHorizontal: 20,
              borderRadius: 22,
              backgroundColor: valid ? t.brand : t.surface2,
              justifyContent: 'center',
            }}>
            <T v="bodyBold" color={valid ? t.onBrand : t.muted}>
              Invite
            </T>
          </Tap>
        </View>
      </View>
      <Tap
        onPress={onSearch}
        style={{
          paddingVertical: 16,
          paddingHorizontal: 20,
          borderRadius: 28,
          backgroundColor: t.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}>
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 18,
            backgroundColor: t.surface2,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="search" color={t.text} size={22} />
        </View>
        <View style={{flex: 1, gap: 1}}>
          <T v="bodySemi">Already on Trakio?</T>
          <T v="label" color={t.muted}>
            Find them by their full email or phone.
          </T>
        </View>
        <Icon name="chevron" color={t.muted} size={20} />
      </Tap>
    </>
  );
};
