import React, {useEffect, useMemo, useState} from 'react';
import socket from '../../utils/socket';
import {useNavigation} from '@react-navigation/native';
import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import type {TabStackParamList} from '../../navigators/MainTabs';
import {useWindowDimensions, View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi, {FriendBalance} from '../../services/friendsApi';
import moneyApi from '../../services/moneyApi';
import splitApi from '../../services/splitApi';
import {
  Avatar,
  Button,
  Cookie,
  Icon,
  Screen,
  Segmented,
  T,
  Tap,
  firstName,
  rupees,
  shapeFor,
} from '../../ui';
import {font} from '../../theme/type';
import {look} from '../shared/look';
import {AddFriendSheet} from '../shared/AddFriendSheet';
import {ActivityButton} from '../shared/ActivityButton';
import {FirstRunHome} from '../shared/FirstRun';
import {NewGroupSheet} from '../shared/NewGroupSheet';
import {PersonSheet, SheetPerson} from '../shared/PersonSheet';

type Filter = 'all' | 'owed' | 'owe';

// Where up to four people sit in the field, on a 350 by 300 grid.
const SPOTS: Record<number, [number, number][]> = {
  1: [[175, 140]],
  2: [
    [100, 112],
    [262, 190],
  ],
  3: [
    [94, 104],
    [268, 82],
    [238, 230],
  ],
  4: [
    [94, 104],
    [268, 82],
    [238, 230],
    [92, 254],
  ],
};

const toSheet = (p: FriendBalance): SheetPerson => ({
  id: p.friendId,
  name: p.name,
  photo: p.image,
  isFriend: p.isFriend,
  isPlaceholder: p.isPlaceholder,
  relation: p.relation,
  parts: p.parts,
});

/** Balance first, then the people behind it. */
const Home = () => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const tabs = useNavigation<BottomTabNavigationProp<TabStackParamList>>();
  const {user} = useAuth();
  const {width} = useWindowDimensions();
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<SheetPerson | null>(null);

  const people = useLoad(() => friendsApi.getPeople());
  const refreshPeople = people.reload;
  useEffect(() => {
    const refresh = () => refreshPeople();
    socket.on('relationships_changed', refresh);
    return () => {
      socket.off('relationships_changed', refresh);
    };
  }, [refreshPeople]);
  // Nothing split yet means a new account: show how to start instead.
  const first = useLoad(async () => {
    const res = await splitApi.getEntries({limit: 1});
    return res.data.data.entries.length === 0;
  });
  const newbie = first.data === true;
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const money = useLoad(() => moneyApi.summary());

  const summary = people.data?.summary;
  const list = people.data?.people ?? [];
  const withBalance = list.filter(p => p.balance !== 0);
  const net = summary?.net ?? 0;

  const fieldWidth = width - 40;
  const scale = fieldWidth / 350;
  const field = useMemo(() => {
    const top = withBalance.slice(0, 4);
    const max = Math.max(1, ...top.map(p => Math.abs(p.balance)));
    const spots = SPOTS[top.length] ?? [];
    return top.map((p, i) => {
      const small = i === 3;
      const size =
        Math.max(
          small ? 92 : 116,
          Math.min(
            small ? 100 : 188,
            188 * Math.sqrt(Math.abs(p.balance) / max),
          ),
        ) * scale;
      const [cx, cy] = spots[i];
      return {
        person: p,
        size,
        x: cx * scale - size / 2,
        y: cy * scale - size / 2,
      };
    });
  }, [withBalance, scale]);

  const debt = withBalance
    .filter(p => p.balance < 0)
    .sort((a, b) => a.balance - b.balance)[0];
  const next = debt ?? withBalance[0];

  const reload = () => {
    people.reload();
    money.reload();
    first.reload();
  };

  const m = money.data;
  const moneyLine = m
    ? m.left !== null
      ? `${rupees(m.left)} left`
      : m.spent > 0
      ? `${rupees(m.spent)} spent`
      : 'Set a budget'
    : ' ';

  return (
    <Screen
      bottomSpace={124}
      gap={0}
      refreshing={people.refreshing}
      onRefresh={() => {
        people.reload(true);
        money.reload();
        first.reload();
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 48,
        }}>
        <T style={[font.display, {fontSize: 20}]}>trakio</T>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
        <ActivityButton />
        <Tap
          accessibilityLabel="Your profile"
          onPress={() => nav.navigate('Profile')}>
          <Avatar
            id={user.userId || 'me'}
            name={user.name || 'You'}
            photo={user.photoUrl || null}
            size={48}
            fill={t.brandC}
            ink={t.onBrandC}
            textSize={14}
          />
        </Tap>
        </View>
      </View>

      {!!people.data?.pendingInvitations && (
        <View style={{paddingVertical: 12}}>
          <Button
            label="Review expense invitations"
            tone="tonal"
            onPress={() => tabs.navigate('Friends')}
          />
        </View>
      )}
      {newbie || (people.data && withBalance.length === 0) ? (
        <FirstRunHome
          settled={!newbie}
          name={firstName(user.name || 'there')}
          onSplit={() => nav.navigate('NewSplit')}
          onGroup={() => setCreating(true)}
          onFriend={() => setAdding(true)}
        />
      ) : (
        <>
          <View style={{paddingTop: 6}}>
            <T v="body" color={t.muted}>
              {net > 0
                ? 'Overall, you get back'
                : net < 0
                ? 'Overall, you owe'
                : 'Overall, you are'}
            </T>
            <T v="hero">{summary ? (net === 0 ? 'Even' : rupees(net)) : ' '}</T>
          </View>

          <View style={{paddingTop: 10}}>
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                {key: 'all', label: 'All', grow: 0.7},
                {
                  key: 'owed',
                  label: `Get back ${rupees(summary?.youAreOwed ?? 0)}`,
                  grow: 1.5,
                },
                {
                  key: 'owe',
                  label: `Owe ${rupees(summary?.youOwe ?? 0)}`,
                  grow: 1.1,
                },
              ]}
            />
          </View>

          <View style={{width: fieldWidth, height: 300 * scale, marginTop: 8}}>
            {field.map(({person, size, x, y}) => {
              const L = look(t, person.balance);
              const dim =
                (filter === 'owed' && person.balance < 0) ||
                (filter === 'owe' && person.balance > 0);
              const big = size > 124 * scale;
              return (
                <Tap
                  key={person.friendId}
                  accessibilityLabel={`${person.name}${
                    person.balance > 0 ? ' owes you ' : ', you owe '
                  }${rupees(person.balance)}`}
                  onPress={() => setOpen(toSheet(person))}
                  style={{
                    position: 'absolute',
                    left: x,
                    top: y,
                    width: size,
                    height: size,
                    opacity: dim ? 0.22 : 1,
                  }}>
                  <Cookie
                    path={shapeFor(person.friendId)}
                    size={size}
                    fill={L.fill}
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
                    }}>
                    <T v="bodySemi" color={L.ink} numberOfLines={1}>
                      {firstName(person.name)}
                    </T>
                    <T
                      style={[
                        font.display,
                        {
                          fontSize: big ? 28 : 20,
                          lineHeight: big ? 32 : 24,
                          color: L.ink,
                        },
                      ]}>
                      {rupees(person.balance)}
                    </T>
                    <T v="label" color={L.ink}>
                      {person.balance > 0 ? 'owes you' : 'you owe'}
                    </T>
                  </View>
                </Tap>
              );
            })}
            {people.data && withBalance.length === 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: 40,
                  bottom: 40,
                  left: 30,
                  right: 30,
                  borderRadius: 40,
                  backgroundColor: t.brandC,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}>
                <T v="h2" color={t.onBrandC}>
                  All even
                </T>
                <T v="body" color={t.onBrandC}>
                  {list.length
                    ? 'Nobody owes anybody.'
                    : 'Split something to get started.'}
                </T>
              </View>
            ) : null}
          </View>

          {next ? (
            <View
              style={{
                marginTop: 8,
                padding: 14,
                paddingLeft: 20,
                borderRadius: 28,
                backgroundColor: t.surface,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              }}>
              <View style={{flex: 1, gap: 2}}>
                <T v="bodySemi">
                  {debt
                    ? `Pay ${firstName(debt.name)} ${rupees(debt.balance)}`
                    : `Nudge ${firstName(next.name)}`}
                </T>
                <T v="label" color={t.muted}>
                  {debt
                    ? 'Then you two are even'
                    : `${firstName(next.name)} owes you ${rupees(
                        next.balance,
                      )}`}
                </T>
              </View>
              <Tap
                onPress={() => setOpen(toSheet(next))}
                style={{
                  height: 52,
                  paddingHorizontal: 22,
                  borderRadius: 20,
                  backgroundColor: t.brand,
                  justifyContent: 'center',
                }}>
                <T v="bodySemi" color={t.onBrand}>
                  {debt ? 'Settle' : 'Remind'}
                </T>
              </Tap>
            </View>
          ) : null}
        </>
      )}

      <Tap
        onPress={() => nav.navigate('Money')}
        accessibilityLabel={`My money, ${moneyLine}`}
        style={{
          marginTop: 8,
          height: 78,
          paddingHorizontal: 20,
          borderRadius: 28,
          backgroundColor: t.moneyC,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}>
        <View style={{flex: 1}}>
          <T v="label" color={t.onMoneyC}>
            My money
          </T>
          <T v="h2" color={t.onMoneyC}>
            {moneyLine}
          </T>
        </View>
        <Icon name="open" color={t.onMoneyC} size={26} weight={2.2} />
      </Tap>

      <NewGroupSheet visible={creating} onClose={() => setCreating(false)} />
      <AddFriendSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onChanged={reload}
      />
      <PersonSheet
        person={open}
        onClose={() => setOpen(null)}
        onChanged={reload}
      />
    </Screen>
  );
};

export default Home;
