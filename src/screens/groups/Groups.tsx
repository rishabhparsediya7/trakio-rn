import React, {useState} from 'react';
import {View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import groupApi, {GroupListItem} from '../../services/groupApi';
import {
  Avatar,
  Cookie,
  Header,
  Icon,
  IconButton,
  Loading,
  Screen,
  SectionLabel,
  T,
  Tap,
  firstName,
  groupIcon,
  groupShape,
  rupees,
  shortDate,
} from '../../ui';
import {look} from '../shared/look';
import {NewGroupSheet} from '../shared/NewGroupSheet';

/** Starting points for someone with no groups yet. */
const TEMPLATES = [
  {type: 'trip', name: 'A trip', sub: 'Hotels, cabs, food', draft: 'Goa trip'},
  {
    type: 'home',
    name: 'Your flat',
    sub: 'Rent, bills, groceries',
    draft: 'Flat',
  },
  {type: 'couple', name: 'You two', sub: 'Dates and shared plans', draft: 'Us'},
  {
    type: 'work',
    name: 'Office',
    sub: 'Lunches and gifts',
    draft: 'Office lunch',
  },
] as const;

const lastLine = (g: GroupListItem) => {
  const e = g.lastEntry;
  if (!e) {
    return 'No splits yet';
  }
  return `Last: ${
    e.kind === 'payment' ? 'payment' : e.description || 'expense'
  }, ${shortDate(e.date)}`;
};

const Faces = ({g, ring}: {g: GroupListItem; ring: string}) => {
  const t = useTokens();
  return (
    <View style={{flexDirection: 'row'}}>
      {g.members.slice(0, 5).map((m, i) => (
        <View key={m.id} style={{marginLeft: i ? -8 : 0}}>
          <Avatar
            id={m.id}
            name={m.name}
            photo={m.profilePicture}
            size={36}
            fill={t.surface}
            ink={t.text}
            ring={ring}
            textSize={13}
          />
        </View>
      ))}
    </View>
  );
};

/** Open groups as big colour cards, settled ones in a quiet list below. */
const Groups = () => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const [creating, setCreating] = useState(false);
  const [template, setTemplate] = useState<{name: string; type: string} | null>(
    null,
  );
  const groups = useLoad(() => groupApi.list({includeLeft: true}));

  const all = groups.data ?? [];
  const list = all.filter(g => !g.leftAt);
  const left = all.filter(g => g.leftAt);
  const openGroups = list.filter(
    g => g.balanceSummary.net !== 0 || !g.isSettled || !g.lastEntry,
  );
  const done = list.filter(g => !openGroups.includes(g));
  const total =
    Math.round(list.reduce((s, g) => s + g.balanceSummary.net * 100, 0)) / 100;

  return (
    <Screen
      bottomSpace={128}
      gap={12}
      refreshing={groups.refreshing}
      onRefresh={() => groups.reload(true)}>
      <Header
        title="Groups"
        big
        right={
          <IconButton
            icon="plus"
            tone="tonal"
            size={52}
            label="New group"
            onPress={() => setCreating(true)}
          />
        }
      />
      {list.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            paddingBottom: 4,
          }}>
          <T v="body" color={t.muted}>
            {total > 0
              ? 'Across groups, you get back'
              : total < 0
              ? 'Across groups, you owe'
              : 'Across groups, you are'}
          </T>
          <T v="h2">{total === 0 ? 'Even' : rupees(total)}</T>
        </View>
      ) : null}

      {!groups.data ? <Loading /> : null}
      {groups.data && all.length === 0 ? (
        <>
          <T v="body" color={t.muted}>
            Keep a trip, a home or a team’s bills in one place. Start from one
            of these.
          </T>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
            {TEMPLATES.map(x => {
              const [bg, fg] = {
                trip: [t.owedC, t.onOwedC],
                home: [t.brandC, t.onBrandC],
                couple: [t.oweC, t.onOweC],
                work: [t.moneyC, t.onMoneyC],
              }[x.type]!;
              return (
                <View key={x.type} style={{width: '48.5%'}}>
                  <Tap
                    accessibilityLabel={`Start ${x.name}`}
                    onPress={() => setTemplate({name: x.draft, type: x.type})}
                    style={{
                      height: 176,
                      padding: 18,
                      borderRadius: 32,
                      backgroundColor: bg,
                      justifyContent: 'space-between',
                    }}>
                    <Cookie path={groupShape(x.type)} size={56} fill={fg}>
                      <Icon name={groupIcon(x.type)} color={bg} size={24} />
                    </Cookie>
                    <View style={{gap: 2}}>
                      <T v="h3" color={fg}>
                        {x.name}
                      </T>
                      <T v="label" color={fg}>
                        {x.sub}
                      </T>
                    </View>
                  </Tap>
                </View>
              );
            })}
          </View>
          <T
            v="label"
            color={t.muted}
            style={{textAlign: 'center', paddingTop: 4}}>
            Or tap + to name your own.
          </T>
        </>
      ) : null}

      {openGroups.map(g => {
        const b = g.balanceSummary.net;
        const L = look(t, b);
        const bg = b === 0 ? t.surface : L.fill;
        const fg = b === 0 ? t.text : L.ink;
        return (
          <Tap
            key={g.id}
            scaleTo={0.97}
            onPress={() => nav.navigate('Group', {groupId: g.id})}
            accessibilityLabel={`${g.name}, ${
              b > 0 ? 'you get back' : b < 0 ? 'you owe' : 'all settled'
            } ${b ? rupees(b) : ''}`}
            style={{
              padding: 20,
              borderRadius: 32,
              backgroundColor: bg,
              gap: 16,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
              <Cookie
                path={groupShape(g.type)}
                size={56}
                fill={b === 0 ? t.surface2 : L.ink}>
                <Icon
                  name={groupIcon(g.type)}
                  color={b === 0 ? t.text : L.fill}
                  size={24}
                />
              </Cookie>
              <View style={{flex: 1, minWidth: 0}}>
                <T v="h3" color={fg} numberOfLines={1}>
                  {g.name}
                </T>
                <T v="label" color={fg} numberOfLines={1}>
                  {lastLine(g)}
                </T>
              </View>
              <Faces g={g} ring={b === 0 ? t.surface : L.fill} />
            </View>
            {b !== 0 ? (
              <View
                style={{flexDirection: 'row', alignItems: 'baseline', gap: 8}}>
                <T v="h1" color={fg}>
                  {rupees(b)}
                </T>
                <T v="bodySemi" color={fg}>
                  {b > 0 ? 'you get back' : 'you owe'}
                </T>
              </View>
            ) : (
              <T v="bodySemi" color={t.muted}>
                {g.lastEntry ? 'You are even here' : 'Add the first split'}
              </T>
            )}
            {g.yourDebts.length ? (
              <View style={{gap: 6}}>
                {g.yourDebts.slice(0, 3).map(d => (
                  <View
                    key={d.userId}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                    <T v="body" color={fg}>
                      {d.amount > 0
                        ? `${firstName(d.name)} owes you`
                        : `You owe ${firstName(d.name)}`}
                    </T>
                    <T v="bodyBold" color={fg}>
                      {rupees(d.amount)}
                    </T>
                  </View>
                ))}
              </View>
            ) : null}
          </Tap>
        );
      })}

      {[
        {title: 'Settled', items: done},
        {title: 'Left', items: left},
      ].map(({title, items}) =>
        items.length > 0 ? (
          <React.Fragment key={title}>
            <SectionLabel>{title}</SectionLabel>
            {items.map(g => (
              <Tap
                key={g.id}
                scaleTo={0.97}
                onPress={() => nav.navigate('Group', {groupId: g.id})}
                style={{
                  height: 80,
                  paddingHorizontal: 20,
                  borderRadius: 28,
                  backgroundColor: t.surface,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                }}>
                <View style={{flex: 1, minWidth: 0}}>
                  <T v="h3" numberOfLines={1}>
                    {g.name}
                  </T>
                  <T v="label" color={t.muted} numberOfLines={1}>
                    {g.leftAt ? `Left on ${shortDate(g.leftAt)}` : lastLine(g)}
                  </T>
                </View>
                {g.leftAt ? (
                  <View
                    style={{
                      backgroundColor: t.surface2,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 16,
                    }}>
                    <T v="labelSemi" color={t.muted}>
                      Read only
                    </T>
                  </View>
                ) : (
                  <Faces g={g} ring={t.surface} />
                )}
              </Tap>
            ))}
          </React.Fragment>
        ) : null,
      )}

      <NewGroupSheet
        visible={creating || !!template}
        onClose={() => {
          setCreating(false);
          setTemplate(null);
        }}
        initialName={template?.name}
        initialType={template?.type}
      />
    </Screen>
  );
};

export default Groups;
