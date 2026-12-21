import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import groupApi from '../../services/groupApi';
import splitApi, {Entry} from '../../services/splitApi';
import {
  Avatar,
  Button,
  ButtonRow,
  Card,
  Empty,
  Header,
  Icon,
  IconButton,
  IconName,
  Loading,
  Screen,
  SearchField,
  Segmented,
  SectionLabel,
  SettingRow,
  T,
  Tap,
  categoryIcon,
  dayMonth,
  firstName,
  groupTypeLabel,
  monthKey,
  monthName,
  rupees,
  shortDate,
} from '../../ui';
import {look} from '../shared/look';
import {PersonSheet, SheetPerson} from '../shared/PersonSheet';
import GroupChat from './GroupChat';

type Tab = 'exp' | 'bal' | 'tot' | 'chat';

/** One row of the group's list: an expense or a payment. */
export const EntryRow = ({
  entry,
  first,
  onPress,
}: {
  entry: Entry;
  first: boolean;
  onPress: () => void;
}) => {
  const t = useTokens();
  const {user} = useAuth();
  const pay = entry.kind === 'payment';
  const L = look(t, pay ? 0 : entry.yourEffect);
  const {day, mon} = dayMonth(entry.date);
  const payee =
    entry.paidTo === user.userId ? 'you' : firstName(entry.paidToName ?? '');
  const payer =
    entry.paidBy === user.userId ? 'You' : firstName(entry.paidByName);
  return (
    <Tap
      scaleTo={0.98}
      onPress={onPress}
      style={{
        height: 78,
        paddingLeft: 14,
        paddingRight: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.line,
      }}>
      <View style={{width: 32, alignItems: 'center'}}>
        <T v="bodyBold" color={t.muted}>
          {day}
        </T>
        <T v="label" color={t.muted}>
          {mon}
        </T>
      </View>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 18,
          backgroundColor: L.fill,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon
          name={pay ? 'pay' : categoryIcon(entry.category)}
          color={L.ink}
          size={22}
        />
      </View>
      <View style={{flex: 1, minWidth: 0}}>
        <T v="bodySemi" numberOfLines={1}>
          {pay ? `${payer} paid ${payee}` : entry.description}
        </T>
        <T v="label" color={t.muted} numberOfLines={1}>
          {pay
            ? entry.description || 'Payment'
            : `${payer} paid ${rupees(entry.amount)}`}
        </T>
      </View>
      <View style={{alignItems: 'flex-end'}}>
        {pay ? null : (
          <T v="label" color={L.tone}>
            {entry.yourEffect > 0
              ? 'you lent'
              : entry.yourEffect < 0
              ? 'you owe'
              : 'not in it'}
          </T>
        )}
        <T v="bodyBold" color={pay ? t.text : L.tone}>
          {pay
            ? rupees(entry.amount)
            : entry.yourEffect === 0
            ? ''
            : rupees(entry.yourEffect)}
        </T>
      </View>
    </Tap>
  );
};

/** Expenses grouped by month, newest first. */
export const EntryList = ({
  entries,
  onOpen,
}: {
  entries: Entry[];
  onOpen: (e: Entry) => void;
}) => {
  const t = useTokens();
  const months: {key: string; label: string; items: Entry[]}[] = [];
  for (const e of entries) {
    const key = monthKey(e.date);
    const last = months[months.length - 1];
    if (last?.key === key) {
      last.items.push(e);
    } else {
      months.push({key, label: monthName(e.date), items: [e]});
    }
  }
  return (
    <>
      {months.map(m => (
        <View key={m.key} style={{gap: 12}}>
          <T
            v="bodySemi"
            color={t.muted}
            style={{paddingHorizontal: 4, paddingTop: 4}}>
            {m.label}
          </T>
          <Card>
            {m.items.map((e, i) => (
              <EntryRow
                key={e.id}
                entry={e}
                first={i === 0}
                onPress={() => onOpen(e)}
              />
            ))}
          </Card>
        </View>
      ))}
    </>
  );
};

const PAGE = 30;

const IDEAS: [string, IconName, string][] = [
  ['Hotel or stay', 'travel', 'split equally'],
  ['Dinners', 'food', 'whoever paid'],
  ['Cabs and tickets', 'transport', 'by shares'],
];

/** A group: where you stand, its people, and its expenses, balances and totals. */
const Group = () => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const {user} = useAuth();
  const {groupId} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'Group'>>().params;
  const [tab, setTab] = useState<Tab>('exp');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<SheetPerson | null>(null);
  const [more, setMore] = useState<Entry[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const details = useLoad(() => groupApi.details(groupId), [groupId]);
  const entries = useLoad(async () => {
    const res = await splitApi.getEntries({
      groupId,
      search: search || undefined,
      limit: PAGE,
    });
    setMore([]);
    setPage(1);
    setHasMore(res.data.data.hasMore);
    return res.data.data.entries;
  }, [groupId, search]);

  const loadMore = async () => {
    const next = page + 1;
    const res = await splitApi.getEntries({
      groupId,
      search: search || undefined,
      limit: PAGE,
      page: next,
    });
    setMore(m => [...m, ...res.data.data.entries]);
    setHasMore(res.data.data.hasMore);
    setPage(next);
  };

  const reload = () => {
    details.reload();
    entries.reload();
  };

  const g = details.data;
  const me = g?.members.find(m => m.id === user.userId);
  const net = me?.net ?? 0;
  const myDebts = useMemo(
    () =>
      (g?.debts ?? []).filter(
        d => d.from === user.userId || d.to === user.userId,
      ),
    [g, user.userId],
  );

  const sheetFor = (otherId: string): SheetPerson | null => {
    if (!g) {
      return null;
    }
    const other = g.members.find(m => m.id === otherId);
    const amount = myDebts
      .filter(d => d.from === otherId || d.to === otherId)
      .reduce((s, d) => s + (d.to === user.userId ? d.amount : -d.amount), 0);
    return {
      id: otherId,
      name: other?.name ?? 'Someone',
      photo: other?.profilePicture,
      isPlaceholder: other?.isPlaceholder,
      relation: other?.relation ?? null,
      isFriend: other?.relation === 'friend',
      parts: amount ? [{groupId, groupName: g.name, amount}] : [],
    };
  };

  const settleUp = () => {
    if (myDebts.length === 1) {
      const d = myDebts[0];
      setOpen(sheetFor(d.from === user.userId ? d.to : d.from));
    } else {
      setTab('bal');
    }
  };

  const toggleSimplify = async () => {
    if (!g) {
      return;
    }
    details.setData({...g, simplifyDebts: !g.simplifyDebts});
    try {
      await groupApi.update({groupId, simplifyDebts: !g.simplifyDebts});
    } finally {
      details.reload();
    }
  };

  if (!g) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} />
        {details.error ? (
          <Empty title="Could not open this group" hint={details.error} />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const nMax = Math.max(1, ...g.members.map(m => Math.abs(m.net)));
  // A group with nothing in it yet gets a next step instead of an empty list.
  const fresh =
    !g.leftAt && !!entries.data && entries.data.length === 0 && !search;
  const alone = g.members.filter(m => m.isMember).length <= 1;
  const L = look(t, net);
  const list = [...(entries.data ?? []), ...more];
  const chat = tab === 'chat';

  const top = (
    <>
      <Header
        onBack={() => nav.goBack()}
        title={g.name}
        sub={`${groupTypeLabel(g.type)}, ${
          g.members.filter(m => m.isMember).length
        } people`}
        right={
          <IconButton
            icon="settings"
            label="Group settings"
            onPress={() => nav.navigate('GroupSettings', {groupId})}
          />
        }
      />
      {g.leftAt ? (
        <View
          style={{
            backgroundColor: t.surface2,
            padding: 16,
            borderRadius: 20,
            gap: 4,
          }}>
          <T v="bodySemi">You left on {shortDate(g.leftAt)}</T>
          <T v="label" color={t.muted}>
            Read-only history through the day you left.
          </T>
        </View>
      ) : !chat ? (
        <>
          <View>
            <T v="body" color={t.muted}>
              {net > 0
                ? 'You get back'
                : net < 0
                ? 'You owe'
                : myDebts.length
                ? 'You are even'
                : 'All settled'}
            </T>
            <T v="hero" color={net === 0 ? t.text : L.tone}>
              {net === 0 ? 'Even' : rupees(net)}
            </T>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: 14,
              alignItems: 'flex-end',
              paddingVertical: 4,
            }}>
            {g.members.map(m => {
              const ML = look(t, m.net);
              const size = 54 + 44 * Math.sqrt(Math.abs(m.net) / nMax);
              return (
                <Tap
                  key={m.id}
                  disabled={m.id === user.userId}
                  onPress={() => setOpen(sheetFor(m.id))}
                  style={{
                    minWidth: 78,
                    alignItems: 'center',
                    gap: 6,
                    opacity: m.isMember ? 1 : 0.6,
                  }}>
                  <Avatar
                    id={m.id}
                    name={m.name}
                    photo={m.profilePicture}
                    size={size}
                    fill={ML.fill}
                    ink={ML.ink}
                    textSize={20}
                  />
                  <View style={{alignItems: 'center'}}>
                    <T v="labelSemi">
                      {m.id === user.userId ? 'You' : firstName(m.name)}
                    </T>
                    <T v="labelSemi" color={ML.tone}>
                      {m.net === 0 ? 'Even' : rupees(m.net, {sign: true})}
                    </T>
                  </View>
                </Tap>
              );
            })}
            <Tap
              accessibilityLabel="Add people"
              onPress={() => nav.navigate('AddMembers', {groupId})}
              style={{
                width: 54,
                height: 54,
                marginBottom: 42,
                borderRadius: 20,
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: t.muted,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="plus" color={t.muted} size={22} />
            </Tap>
          </ScrollView>
        </>
      ) : null}
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          {key: 'exp', label: 'Expenses'},
          {key: 'bal', label: 'Balances'},
          {key: 'tot', label: 'Totals'},
          {key: 'chat', label: 'Chat'},
        ]}
      />
    </>
  );

  if (chat) {
    return (
      <Screen scroll={false} bottomSpace={0}>
        {top}
        <View style={{flex: 1, marginHorizontal: -20}}>
          <GroupChat
            readOnly={!!g.leftAt}
            groupId={groupId}
            groupName={g.name}
            isEmbedded
          />
        </View>
      </Screen>
    );
  }

  const openEntry = (e: Entry) =>
    nav.navigate(
      'ExpenseDetail',
      e.kind === 'payment' ? {payment: e} : {splitId: e.id},
    );

  const totals = g.totals;
  const catMax = Math.max(1, ...totals.byCategory.map(c => c.amount));
  const perMax = Math.max(
    1,
    ...totals.perMember.map(p => Math.max(p.paid, p.share)),
  );

  return (
    <Screen
      refreshing={details.refreshing}
      onRefresh={() => {
        details.reload(true);
        entries.reload();
      }}
      footer={
        g.leftAt ? undefined : (
          <ButtonRow>
            <Button
              label="Settle up"
              tone={myDebts.length ? 'owe' : 'plain'}
              disabled={!myDebts.length}
              onPress={settleUp}
              lift
            />
            <Button
              label="Split"
              icon="plus"
              onPress={() => nav.navigate('NewSplit', {groupId})}
              lift
            />
          </ButtonRow>
        )
      }>
      {top}

      {tab === 'exp' && fresh ? (
        <>
          <View
            style={{
              padding: 22,
              borderRadius: 32,
              backgroundColor: t.brandC,
              gap: 14,
            }}>
            <View style={{gap: 6}}>
              <T v="h2" color={t.onBrandC}>
                {alone
                  ? 'Add people, then split the first bill'
                  : 'Split the first bill'}
              </T>
              <T v="body" color={t.onBrandC}>
                {alone
                  ? 'Everyone you add can see and add expenses here.'
                  : `Every bill here is shared by the people in ${g.name}.`}
              </T>
            </View>
            <ButtonRow>
              <Button
                label="Add people"
                tone={alone ? 'brand' : 'plain'}
                height={56}
                onPress={() => nav.navigate('AddMembers', {groupId})}
              />
              <Button
                label="Split a bill"
                tone={alone ? 'plain' : 'brand'}
                height={56}
                onPress={() => nav.navigate('NewSplit', {groupId})}
              />
            </ButtonRow>
          </View>
          <Card style={{paddingHorizontal: 20, paddingVertical: 6}}>
            {IDEAS.map(([name, icon, hint], i) => (
              <View
                key={name}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  height: 64,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.line,
                }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: t.line,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Icon name={icon} color={t.muted} size={20} />
                </View>
                <T v="body" color={t.muted} style={{flex: 1}}>
                  {name}
                </T>
                <T v="label" color={t.muted}>
                  {hint}
                </T>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {tab === 'exp' && !fresh ? (
        <>
          <SearchField
            placeholder="Search expenses"
            value={query}
            onChangeText={setQuery}
          />
          {!entries.data ? (
            <Loading />
          ) : (
            <EntryList entries={list} onOpen={openEntry} />
          )}
          {entries.data && list.length === 0 ? (
            <T
              v="body"
              color={t.muted}
              style={{padding: 36, textAlign: 'center'}}>
              {search ? 'Nothing matches' : 'No splits yet'}
            </T>
          ) : null}
          {hasMore ? (
            <Button
              label="Show more"
              tone="plain"
              height={52}
              onPress={loadMore}
            />
          ) : null}
        </>
      ) : null}

      {tab === 'bal' ? (
        <>
          <Card>
            {g.debts.map((d, i) => {
              const mine =
                !g.leftAt && (d.from === user.userId || d.to === user.userId);
              const DL = look(
                t,
                d.to === user.userId ? 1 : d.from === user.userId ? -1 : 0,
              );
              const from = g.members.find(m => m.id === d.from);
              const to = g.members.find(m => m.id === d.to);
              const text =
                d.from === user.userId
                  ? `You owe ${firstName(d.toName)}`
                  : d.to === user.userId
                  ? `${firstName(d.fromName)} owes you`
                  : `${firstName(d.fromName)} owes ${firstName(d.toName)}`;
              return (
                <Tap
                  key={`${d.from}-${d.to}`}
                  scaleTo={0.98}
                  disabled={!mine}
                  onPress={() =>
                    setOpen(sheetFor(d.from === user.userId ? d.to : d.from))
                  }
                  style={{
                    height: 92,
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <View style={{width: 80, height: 48}}>
                    <Avatar
                      id={d.from}
                      name={d.fromName}
                      photo={from?.profilePicture}
                      size={48}
                      fill={DL.fill}
                      ink={DL.ink}
                      style={{position: 'absolute', left: 0}}
                    />
                    <Avatar
                      id={d.to}
                      name={d.toName}
                      photo={to?.profilePicture}
                      size={48}
                      fill={t.surface}
                      ink={t.text}
                      ring={t.muted}
                      style={{position: 'absolute', left: 32}}
                    />
                  </View>
                  <View style={{flex: 1}}>
                    <T v="bodySemi">{text}</T>
                    <T v="label" color={t.muted}>
                      {g.leftAt
                        ? 'When you left'
                        : d.from === user.userId
                        ? 'Settle'
                        : d.to === user.userId
                        ? 'Remind or mark paid'
                        : 'Between them'}
                    </T>
                  </View>
                  <T v="title" color={DL.tone}>
                    {rupees(d.amount)}
                  </T>
                </Tap>
              );
            })}
            {g.debts.length === 0 ? <Empty title="All even" /> : null}
          </Card>
          {!g.leftAt && (
            <Card>
              <SettingRow
                title="Simplify debts"
                hint={
                  g.paymentsNeeded.direct > g.paymentsNeeded.simplified
                    ? `${g.paymentsNeeded.direct} payments become ${g.paymentsNeeded.simplified}`
                    : 'Fewest payments to get even'
                }
                toggle={g.simplifyDebts}
                onPress={toggleSimplify}
              />
            </Card>
          )}
        </>
      ) : null}

      {tab === 'tot' ? (
        <>
          <View
            style={{
              padding: 22,
              borderRadius: 32,
              backgroundColor: t.brandC,
              gap: 14,
            }}>
            <View>
              <T v="body" color={t.onBrandC}>
                Group spent
              </T>
              <T v="h1" color={t.onBrandC}>
                {rupees(totals.spent)}
              </T>
            </View>
            <View style={{flexDirection: 'row'}}>
              <View style={{flex: 1}}>
                <T v="label" color={t.onBrandC}>
                  You paid
                </T>
                <T v="title" color={t.onBrandC}>
                  {rupees(totals.youPaid)}
                </T>
              </View>
              <View style={{flex: 1}}>
                <T v="label" color={t.onBrandC}>
                  Your share
                </T>
                <T v="title" color={t.onBrandC}>
                  {rupees(totals.yourShare)}
                </T>
              </View>
            </View>
          </View>
          {totals.byCategory.length ? (
            <Card padded>
              <T v="h3">By category</T>
              {totals.byCategory.map(c => (
                <View key={c.name} style={{gap: 6}}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}>
                    <Icon
                      name={categoryIcon(c.name)}
                      color={t.text}
                      size={20}
                    />
                    <T v="body" style={{flex: 1}}>
                      {c.name}
                    </T>
                    <T v="bodyBold">{rupees(c.amount)}</T>
                  </View>
                  <View
                    style={{
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: t.surface2,
                    }}>
                    <View
                      style={{
                        width: `${Math.max(4, (c.amount / catMax) * 100)}%`,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: t.brand,
                      }}
                    />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}
          {totals.perMember.length ? (
            <Card padded>
              <T v="h3">Paid and used</T>
              {totals.perMember.map(p => (
                <View key={p.userId} style={{gap: 5}}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}>
                    <T v="bodySemi">
                      {p.userId === user.userId ? 'You' : firstName(p.name)}
                    </T>
                    <T v="label" color={t.muted}>
                      paid {rupees(p.paid)}, used {rupees(p.share)}
                    </T>
                  </View>
                  <View
                    style={{
                      width: `${(p.paid / perMax) * 100}%`,
                      minWidth: 4,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: t.brand,
                    }}
                  />
                  <View
                    style={{
                      width: `${(p.share / perMax) * 100}%`,
                      minWidth: 4,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: t.moneyC,
                    }}
                  />
                </View>
              ))}
            </Card>
          ) : (
            <SectionLabel>Totals appear after the first split.</SectionLabel>
          )}
        </>
      ) : null}

      <PersonSheet
        person={g.leftAt ? null : open}
        groupId={groupId}
        onClose={() => setOpen(null)}
        onChanged={reload}
      />
    </Screen>
  );
};

export default Group;
