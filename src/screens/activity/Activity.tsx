import {useNavigation} from '@react-navigation/native';
import React, {useRef, useState} from 'react';
import {View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {GhostRows} from '../shared/FirstRun';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import activityApi, {ActivityLogItem} from '../../services/activityApi';
import api from '../../services/api';
import {
  Avatar,
  Button,
  Cookie,
  Header,
  Icon,
  IconButton,
  Loading,
  Screen,
  T,
  Tap,
  cookiePath,
  firstName,
  rupees,
  timeAgo,
  timeOf,
  useSnack,
} from '../../ui';

interface InboxItem {
  id: string;
  title: string;
  body: string;
  type: string;
  data: string | null;
  isRead: boolean;
  createdAt: string;
}

type Row =
  | {kind: 'activity'; at: string; item: ActivityLogItem}
  | {kind: 'inbox'; at: string; item: InboxItem};

const BELL = cookiePath(7, 4);

const parse = (data: string | null) => {
  try {
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
};

/** What happened in your groups and splits, with your inbox mixed in. */
const Activity = () => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const tabs = useNavigation<any>();
  const {user} = useAuth();
  const say = useSnack();
  const [pages, setPages] = useState(1);
  const [markingRead, setMarkingRead] = useState(false);
  const markingRef = useRef(false);

  const feed = useLoad(async () => {
    const [logs, inbox] = await Promise.all([
      activityApi.getFeed(1),
      api.get('/api/notifications/me', {params: {limit: 30}}),
    ]);
    setPages(1);
    // Opening the feed counts as reading it; this view keeps its dots.
    activityApi.markSeen().catch(() => {});
    return {
      logs,
      inbox: (inbox.data?.notifications ?? []) as InboxItem[],
      more: logs.length >= 20,
    };
  });

  const loadMore = async () => {
    const next = pages + 1;
    const logs = await activityApi.getFeed(next);
    feed.setData(d =>
      d ? {...d, logs: [...d.logs, ...logs], more: logs.length >= 20} : d,
    );
    setPages(next);
  };

  const markAllRead = async () => {
    if (markingRef.current) return;
    markingRef.current = true;
    setMarkingRead(true);
    try {
      const results = await Promise.all([
        api.patch('/api/notifications/me/read-all').then(
          () => true,
          () => false,
        ),
        activityApi.markSeen().then(
          () => true,
          () => false,
        ),
      ]);
      feed.setData(d =>
        d
          ? {
              ...d,
              inbox: results[0] ? d.inbox.map(n => ({...n, isRead: true})) : d.inbox,
              logs: results[1] ? d.logs.map(a => ({...a, isRead: true})) : d.logs,
            }
          : d,
      );
      say(results.every(Boolean) ? 'All notifications marked as read' : 'Could not mark all notifications as read. Try again.');
    } finally {
      markingRef.current = false;
      setMarkingRead(false);
    }
  };

  const me = (id: string) => id === user.userId;
  const meName = user.name?.trim();
  const youify = (text: string) =>
    meName ? text.split(meName).join('you').replace(/^you/, 'You') : text;

  const describe = (a: ActivityLogItem) => {
    const actor = me(a.userId) ? 'You' : firstName(a.actorName);
    const m = a.metadata ?? {};
    switch (a.action) {
      case 'expense_created':
        return {
          text: `${actor} split ${m.description ?? 'an expense'}`,
          amount: m.totalAmount,
        };
      case 'expense_updated':
        return {
          text: `${actor} edited ${m.description ?? 'an expense'}`,
          amount: m.totalAmount,
        };
      case 'expense_removed':
        return {
          text: `${actor} removed you from ${m.description ?? 'a split'}`,
          amount: undefined,
        };
      case 'expense_deleted':
        return {
          text: `${actor} deleted ${m.description ?? 'an expense'}`,
          amount: m.totalAmount,
        };
      case 'settlement_created':
      case 'settlement_deleted':
        return {text: youify(a.description), amount: undefined};
      case 'group_created':
        return {
          text: `${actor} made ${a.groupName ?? 'a group'}`,
          amount: undefined,
        };
      default:
        return {
          text: `${actor} ${a.description
            .charAt(0)
            .toLowerCase()}${a.description.slice(1)}`,
          amount: undefined,
        };
    }
  };

  const openActivity = (a: ActivityLogItem) => {
    const splitId = a.splitExpenseId ?? a.metadata?.expenseId;
    if (splitId) {
      nav.navigate('ExpenseDetail', {splitId});
    } else if (a.groupId) {
      nav.navigate('Group', {groupId: a.groupId});
    }
  };

  const openInbox = async (n: InboxItem) => {
    if (!n.isRead) {
      api.patch(`/api/notifications/${n.id}/read`).catch(() => {});
      feed.setData(d =>
        d
          ? {
              ...d,
              inbox: d.inbox.map(x =>
                x.id === n.id ? {...x, isRead: true} : x,
              ),
            }
          : d,
      );
    }
    const data = parse(n.data);
    if (data.splitExpenseId) {
      nav.navigate('ExpenseDetail', {splitId: data.splitExpenseId});
    } else if (data.groupId) {
      nav.navigate('Group', {groupId: data.groupId});
    } else if (n.type.startsWith('splink') || n.type === 'reminder' || n.type === 'chat_message') {
      if (data.senderId && n.type === 'chat_message') nav.navigate('FriendChat', {id: data.senderId});
      else tabs.navigate('Tabs', {screen: 'Friends'});
    }
  };

  const rows: Row[] = [
    ...(feed.data?.logs ?? []).map(item => ({
      kind: 'activity' as const,
      at: item.createdAt,
      item,
    })),
    ...(feed.data?.inbox ?? []).map(item => ({
      kind: 'inbox' as const,
      at: item.createdAt,
      item,
    })),
  ].sort((a, b) => timeOf(b.at) - timeOf(a.at));

  return (
    <Screen
      bottomSpace={128}
      gap={12}
      refreshing={feed.refreshing}
      onRefresh={() => feed.reload(true)}>
      <Header
        title="Activity"
        big
        onBack={() => nav.goBack()}
        right={
          <IconButton
            icon="checkAll"
            label="Mark all notifications as read"
            tone="ghost"
            onPress={markingRead ? undefined : markAllRead}
          />
        }
      />
      {!feed.data ? <Loading /> : null}
      {feed.data && rows.length === 0 ? (
        <>
          <GhostRows />
          <View
            style={{
              alignItems: 'center',
              gap: 6,
              paddingTop: 18,
              paddingHorizontal: 10,
            }}>
            <T v="h2">Quiet for now</T>
            <T v="body" color={t.muted} style={{textAlign: 'center'}}>
              Splits, payments and reminders from your friends show up here.
            </T>
          </View>
          <Button
            label="Split your first bill"
            onPress={() => nav.navigate('NewSplit')}
            style={{marginTop: 6}}
          />
        </>
      ) : null}
      {rows.map(row => {
        if (row.kind === 'activity') {
          const a = row.item;
          const {text, amount} = describe(a);
          const mine = me(a.userId);
          return (
            <Tap
              key={`a-${a.id}`}
              scaleTo={0.98}
              onPress={() => openActivity(a)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingVertical: 16,
                paddingHorizontal: 18,
                borderRadius: 24,
                backgroundColor: t.surface,
              }}>
              <Avatar
                id={a.userId}
                name={a.actorName}
                photo={a.actorPhoto}
                size={48}
                fill={mine ? t.brandC : t.surface2}
                ink={mine ? t.onBrandC : t.text}
                textSize={14}
              />
              <View style={{flex: 1, minWidth: 0}}>
                <T v="body">{text}</T>
                <T v="label" color={t.muted} numberOfLines={1}>
                  {timeAgo(a.createdAt)}
                  {a.groupName ? `, ${a.groupName}` : ''}
                </T>
              </View>
              {amount ? <T v="bodyBold">{rupees(amount)}</T> : null}
              {!a.isRead ? (
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: t.brand,
                  }}
                />
              ) : null}
            </Tap>
          );
        }
        const n = row.item;
        return (
          <Tap
            key={`n-${n.id}`}
            scaleTo={0.98}
            onPress={() => openInbox(n)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              paddingVertical: 16,
              paddingHorizontal: 18,
              borderRadius: 24,
              backgroundColor: t.surface,
            }}>
            <Cookie
              path={BELL}
              size={48}
              fill={n.type === 'reminder' ? t.oweC : t.brandC}>
              <Icon
                name={
                  n.type === 'chat_message'
                    ? 'chat'
                    : n.type.startsWith('splink')
                    ? 'friends'
                    : 'activity'
                }
                size={22}
                color={n.type === 'reminder' ? t.onOweC : t.onBrandC}
              />
            </Cookie>
            <View style={{flex: 1, minWidth: 0}}>
              <T v="body">{n.body || n.title}</T>
              <T v="label" color={t.muted} numberOfLines={1}>
                {timeAgo(n.createdAt)}
                {n.body && n.title ? `, ${n.title}` : ''}
              </T>
            </View>
            {!n.isRead ? (
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: t.brand,
                }}
              />
            ) : null}
          </Tap>
        );
      })}
      {feed.data?.more ? (
        <Button label="Show more" tone="plain" height={52} onPress={loadMore} />
      ) : null}
    </Screen>
  );
};

export default Activity;
