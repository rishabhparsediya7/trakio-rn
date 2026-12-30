import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  View,
} from 'react-native';
import {errorText, useLoad} from '../../../hooks/useLoad';
import {useViewingChat} from '../../../hooks/useViewingChat';
import {AuthorizeNavigationStackList} from '../../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../../navigators/navigators';
import {useAuth} from '../../../providers/AuthProvider';
import {useTokens} from '../../../providers/ThemeContext';
import friendsApi from '../../../services/friendsApi';
import splitApi, {Entry} from '../../../services/splitApi';
import {Message, useChatStore} from '../../../store';
import {font, type} from '../../../theme/type';
import {
  Avatar,
  Button,
  ButtonRow,
  Cookie,
  Icon,
  IconButton,
  IconName,
  Loading,
  SmallButton,
  T,
  Tap,
  categoryIcon,
  cookiePath,
  firstName,
  rupees,
  timeOf,
  useSnack,
} from '../../../ui';
import {getChatDateLabel} from '../../../utils/dates';
import socket from '../../../utils/socket';
import {PersonSheet} from '../../shared/PersonSheet';
import {useRelationship} from '../../shared/RelationshipActions';
import {ReportSheet, ReportTarget} from '../../shared/ReportSheet';
import {useFriendActions} from '../../shared/friendActions';
import {look} from '../../shared/look';
import {
  decryptReceivedMessage,
  fetchAndDecryptChatHistory,
  sendEncryptedMessage,
} from '../../../features/chat/api/messages';
import {Bubble} from './Bubble';
import {
  startVoiceRecording,
  stopVoiceRecording,
  cancelVoiceRecording,
} from '../../../services/nativeMedia';
import {
  makeVoiceMessage,
  parseVoiceMessage,
} from '../../../features/chat/voice';

const PAGE = 30;
const TILE = cookiePath(7, 4);
const TICK = cookiePath(8, 4);

/** Splits that open the new-split screen half filled in. */
const IDEAS: {label: string; kind: IconName}[] = [
  {label: 'Dinner', kind: 'food'},
  {label: 'Cab', kind: 'transport'},
  {label: 'Movie', kind: 'fun'},
  {label: 'Groceries', kind: 'groceries'},
];

type Item = {at: number; entry?: Entry; message?: Message};
type Row =
  | {key: string; kind: 'day'; label: string}
  | {key: string; kind: 'entry'; entry: Entry}
  | {key: string; kind: 'message'; message: Message};

/**
 * Everything between you and one person in one place, like a chat: their
 * splits and payments as cards on the side of whoever paid, mixed in with
 * your messages, newest at the bottom.
 */
const FriendChat = () => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const say = useSnack();
  const {user} = useAuth();
  const me = user.userId;
  const params =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'FriendChat'>>().params;
  const id = params.id;
  useViewingChat(`friend:${id}`);

  const people = useLoad(() => friendsApi.getPeople(), []);
  const relationship = useRelationship(id);
  const state = relationship.data;
  const friendship = useFriendActions(() => {
    people.reload();
    relationship.reload();
  });
  const refreshPeople = people.reload;
  useEffect(() => {
    const refresh = () => refreshPeople();
    socket.on('relationships_changed', refresh);
    return () => {
      socket.off('relationships_changed', refresh);
    };
  }, [refreshPeople]);
  const person = people.data?.people.find(p => p.friendId === id);
  const name = person?.name ?? params.name ?? '';
  const first = firstName(name || 'them');
  const photo = person?.image ?? params.photo ?? null;
  const balance = state?.balance ?? person?.balance ?? 0;
  const relation = state ? state.relation : person?.relation;
  const isFriend = state ? state.isFriend : !!person?.isFriend;
  const isPlaceholder = state ? state.isPlaceholder : !!person?.isPlaceholder;
  const available = state?.available !== false;
  const L = look(t, balance);
  // Messages are encrypted with the other person's key, so they must have joined.
  const canMessage = isFriend && available && !isPlaceholder;
  const canReadMessages = !!(state || person) && !isPlaceholder;

  // Splits and payments with them, newest first, a page at a time.
  const [olderEntries, setOlderEntries] = useState<Entry[]>([]);
  const [entriesMore, setEntriesMore] = useState(false);
  const [page, setPage] = useState(1);
  const latest = useLoad(async () => {
    const res = await splitApi.getEntries({friendId: id, limit: PAGE});
    setOlderEntries([]);
    setPage(1);
    setEntriesMore(res.data.data.hasMore);
    return res.data.data.entries;
  }, [id]);

  const {chats, setMessages, addMessage, prependMessages} = useChatStore();
  const messages = useMemo(() => chats[id] ?? [], [chats, id]);
  const [messagesMore, setMessagesMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const sendVoiceRef = useRef<() => Promise<void>>(async () => {});
  const [sheet, setSheet] = useState(false);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [reminded, setReminded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    if (!canReadMessages) {
      return;
    }
    let live = true;
    const load = () =>
      fetchAndDecryptChatHistory(id).then(res => {
        if (!live) {
          return;
        }
        setMessages(id, res.messages);
        setMessagesMore(res.hasMore);
      });
    load();
    // The socket drops while the app is in the background; catch up on
    // anything sent meanwhile when it comes back.
    socket.on('connect', load);
    return () => {
      live = false;
      socket.off('connect', load);
    };
  }, [id, canReadMessages, setMessages]);

  useEffect(() => {
    if (!canMessage || !me) {
      return;
    }
    const receive = async (payload: {
      senderId: string;
      message: string;
      nonce: string;
    }) => {
      if (payload.senderId !== id) {
        return;
      }
      const plaintext = await decryptReceivedMessage(
        payload.senderId,
        payload.message,
        payload.nonce,
      ).catch(() => null);
      if (!plaintext) {
        return;
      }
      addMessage(id, {
        id: Date.now(),
        message: payload.message,
        nonce: payload.nonce,
        plaintext,
        receiver_id: me,
        sender_id: payload.senderId,
        sent_at: new Date().toISOString(),
      });
    };
    socket.on('receive-message', receive);
    return () => {
      socket.off('receive-message', receive);
    };
  }, [id, me, canMessage, addMessage]);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboard(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboard(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const entries = useMemo(
    () => [...(latest.data ?? []), ...olderEntries],
    [latest.data, olderEntries],
  );
  const oldestEntry = entries.length
    ? timeOf(entries[entries.length - 1].addedAt)
    : Infinity;
  const oldestMessage = messages.length
    ? timeOf(messages[0].sent_at)
    : Infinity;

  // Newest first for the upside-down list, with a day label above each day.
  // Anything older than the edge of a list that still has pages is held back,
  // so a message never shows before the splits around it have loaded.
  const rows = useMemo(() => {
    const edge = Math.max(
      entriesMore ? oldestEntry : -Infinity,
      messagesMore ? oldestMessage : -Infinity,
    );
    const items: Item[] = [
      ...entries.map(entry => ({at: timeOf(entry.addedAt), entry})),
      ...messages.map(message => ({at: timeOf(message.sent_at), message})),
    ]
      .filter(x => x.at >= edge)
      .sort((a, b) => b.at - a.at);
    const out: Row[] = [];
    items.forEach((x, i) => {
      if (x.entry) {
        out.push({key: `e-${x.entry.id}`, kind: 'entry', entry: x.entry});
      } else if (x.message) {
        out.push({
          key: `m-${x.message.id}-${i}`,
          kind: 'message',
          message: x.message,
        });
      }
      const label = getChatDateLabel(
        x.entry?.addedAt ?? x.message?.sent_at ?? '',
      );
      const next = items[i + 1];
      const nextLabel = next
        ? getChatDateLabel(next.entry?.addedAt ?? next.message?.sent_at ?? '')
        : null;
      if (label && label !== nextLabel) {
        out.push({key: `d-${label}-${i}`, kind: 'day', label});
      }
    });
    return out;
  }, [
    entries,
    messages,
    entriesMore,
    messagesMore,
    oldestEntry,
    oldestMessage,
  ]);

  // Load from whichever list is holding the others back.
  const loadOlder = async () => {
    if (loadingOlder) {
      return;
    }
    const fromEntries =
      entriesMore && (!messagesMore || oldestEntry >= oldestMessage);
    if (!fromEntries && !messagesMore) {
      return;
    }
    setLoadingOlder(true);
    try {
      if (fromEntries) {
        const next = page + 1;
        const res = await splitApi.getEntries({
          friendId: id,
          limit: PAGE,
          page: next,
        });
        setOlderEntries(list => [...list, ...res.data.data.entries]);
        setEntriesMore(res.data.data.hasMore);
        setPage(next);
      } else {
        const res = await fetchAndDecryptChatHistory(id, messages[0].sent_at);
        if (res.messages.length) {
          prependMessages(id, res.messages);
        }
        setMessagesMore(res.hasMore);
      }
    } catch (e) {
      say(errorText(e, 'Could not load more'));
    } finally {
      setLoadingOlder(false);
    }
  };

  const reload = () => {
    people.reload();
    latest.reload();
    relationship.reload();
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || !me || !canMessage || sending) {
      return;
    }
    setSending(true);
    try {
      await sendEncryptedMessage(me, id, text);
      setDraft(current => (current.trim() === text ? '' : current));
      addMessage(id, {
        id: Date.now(),
        message: text,
        nonce: '',
        receiver_id: id,
        sender_id: me,
        sent_at: new Date().toISOString(),
        plaintext: text,
      });
    } catch (e) {
      say(e instanceof Error ? e.message : 'Could not send the message');
      relationship.reload();
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(
      () => setRecordSeconds(s => Math.min(s + 1, 30)),
      1000,
    );
    return () => clearInterval(timer);
  }, [recording]);

  const beginVoice = async () => {
    try {
      await startVoiceRecording();
      setRecordSeconds(0);
      setRecording(true);
    } catch (e) {
      say(errorText(e, 'Could not start recording'));
    }
  };
  const discardVoice = async () => {
    await cancelVoiceRecording();
    setRecording(false);
  };
  const sendVoice = async () => {
    if (!me || !canMessage || sending) return;
    setRecording(false);
    setSending(true);
    try {
      const audio = await stopVoiceRecording();
      if (!audio) {
        say('No sound detected. Check your microphone and record again.');
        return;
      }
      const text = makeVoiceMessage(audio, Math.max(1, recordSeconds));
      await sendEncryptedMessage(me, id, text);
      addMessage(id, {
        id: Date.now(),
        message: '',
        nonce: '',
        receiver_id: id,
        sender_id: me,
        sent_at: new Date().toISOString(),
        plaintext: text,
      });
    } catch (e) {
      say(errorText(e, 'Could not send the voice note'));
    } finally {
      setSending(false);
    }
  };
  sendVoiceRef.current = sendVoice;
  useEffect(() => {
    if (recording && recordSeconds >= 30) sendVoiceRef.current();
  }, [recording, recordSeconds]);
  useEffect(
    () => () => {
      cancelVoiceRecording().catch(() => {});
    },
    [],
  );

  const remind = async () => {
    setBusy(true);
    try {
      await splitApi.remind(id);
      setReminded(true);
      say(`Reminder sent to ${first}`);
    } catch (e: any) {
      if (e?.response?.status === 429) {
        setReminded(true);
      }
      say(errorText(e, 'Could not send the reminder'));
    } finally {
      setBusy(false);
    }
  };

  const canSplit =
    available && (isFriend || (isPlaceholder && relation === 'sent'));
  const split = (note?: string, kind?: string) => {
    if (!canSplit) {
      say('Add them as a friend before splitting directly');
      return;
    }
    nav.navigate('NewSplit', {friendIds: [id], note, kind});
  };

  const open = (e: Entry) =>
    nav.navigate(
      'ExpenseDetail',
      e.kind === 'payment' ? {payment: e} : {splitId: e.id},
    );

  const status =
    balance > 0
      ? `Owes you ${rupees(balance)}`
      : balance < 0
      ? `You owe ${rupees(balance)}`
      : person
      ? 'You are even'
      : ' ';

  const loaded = latest.data !== null;
  const empty = loaded && rows.length === 0;

  return (
    <KeyboardAvoidingView
      style={{flex: 1, backgroundColor: t.bg}}
      behavior="padding">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 10,
        }}>
        <IconButton
          icon="back"
          label="Back"
          onPress={() => {
            Keyboard.dismiss();
            nav.goBack();
          }}
        />
        <Tap
          scaleTo={0.98}
          accessibilityLabel={`${name}, ${status}. Open the balance`}
          disabled={!person && !state}
          onPress={() => setSheet(true)}
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          <Avatar
            id={id}
            name={name || '?'}
            photo={photo}
            size={48}
            fill={L.fill}
            ink={L.ink}
            textSize={15}
          />
          <View style={{flex: 1, minWidth: 0}}>
            <T v="title" numberOfLines={1}>
              {name}
            </T>
            <T v="labelSemi" color={L.tone} numberOfLines={1}>
              {status}
            </T>
          </View>
        </Tap>
      </View>

      <View style={{flex: 1}}>
        {!loaded && !latest.error ? (
          <Loading />
        ) : latest.error && !loaded ? (
          <View style={{flex: 1, justifyContent: 'center', padding: 32}}>
            <T v="body" color={t.muted} style={{textAlign: 'center'}}>
              {latest.error}
            </T>
          </View>
        ) : empty ? (
          <View
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 32,
              paddingBottom: 24,
            }}>
            <Avatar
              id={id}
              name={name || '?'}
              photo={photo}
              size={104}
              fill={t.brandC}
              ink={t.onBrandC}
              textSize={32}
            />
            <T v="h2" style={{textAlign: 'center', paddingTop: 8}}>
              Nothing with {first} yet
            </T>
            <T v="body" color={t.muted} style={{textAlign: 'center'}}>
              Splits, payments and messages between you two show up here, newest
              at the bottom.
            </T>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 6,
                paddingTop: 10,
              }}>
              {IDEAS.map(idea => (
                <Tap
                  key={idea.label}
                  accessibilityLabel={`Split ${idea.label} with ${first}`}
                  onPress={() => split(idea.label, idea.kind)}
                  style={{
                    height: 48,
                    paddingLeft: 12,
                    paddingRight: 16,
                    borderRadius: 20,
                    backgroundColor: t.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                  <Icon name={idea.kind} size={20} color={t.text} />
                  <T v="bodySemi">{idea.label}</T>
                </Tap>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            inverted
            data={rows}
            keyExtractor={r => r.key}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{paddingHorizontal: 16, paddingVertical: 8}}
            onEndReachedThreshold={0.4}
            onEndReached={loadOlder}
            ListFooterComponent={
              loadingOlder ? (
                <View style={{paddingVertical: 12}}>
                  <Loading />
                </View>
              ) : null
            }
            renderItem={({item}) =>
              item.kind === 'day' ? (
                <DayLabel label={item.label} />
              ) : item.kind === 'message' ? (
                <Bubble
                  message={item.message}
                  mine={item.message.sender_id === me}
                  onReport={() =>
                    setReport({
                      person: {id, name: name || 'Person'},
                      message: {
                        text: parseVoiceMessage(item.message.plaintext)
                          ? 'Voice note'
                          : item.message.plaintext ?? '',
                        sentAt: item.message.sent_at,
                        // Not the id: live messages only have a local one.
                        reference: item.message.nonce,
                      },
                    })
                  }
                />
              ) : (
                <EntryCard
                  entry={item.entry}
                  me={me}
                  friendId={id}
                  first={first}
                  onPress={() => open(item.entry)}
                />
              )
            }
          />
        )}
      </View>

      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          // Keeps the box clear of the keyboard's suggestion bar on Android.
          paddingBottom: Platform.OS === 'android' && keyboard ? 30 : 12,
          gap: 8,
          backgroundColor: t.bg,
        }}>
        <ButtonRow>
          <Button
            label="Split"
            disabled={!canSplit}
            icon="plus"
            height={52}
            onPress={() => split()}
          />
          {balance < 0 ? (
            <Button
              label={`Settle ${rupees(balance)}`}
              tone="owe"
              height={52}
              onPress={() => setSheet(true)}
            />
          ) : balance > 0 ? (
            <Button
              label={reminded ? 'Reminded' : 'Remind'}
              tone={reminded ? 'plain' : 'owed'}
              height={52}
              disabled={reminded}
              loading={busy}
              onPress={remind}
            />
          ) : null}
        </ButtonRow>
        {canMessage && recording ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <View
              style={{
                flex: 1,
                height: 52,
                borderRadius: 26,
                backgroundColor: t.surface,
                paddingHorizontal: 18,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}>
              <View
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: '#C43543',
                }}
              />
              <T v="bodySemi" style={{flex: 1}}>{`0:${String(
                recordSeconds,
              ).padStart(2, '0')}`}</T>
              <Tap
                accessibilityLabel="Cancel recording"
                onPress={() => {
                  void discardVoice();
                }}
                style={{
                  height: 44,
                  justifyContent: 'center',
                  paddingHorizontal: 5,
                }}>
                <T v="labelSemi" color={t.muted}>
                  Cancel
                </T>
              </Tap>
            </View>
            <Tap
              accessibilityLabel="Send voice note"
              onPress={() => {
                void sendVoice();
              }}
              style={{
                width: 52,
                height: 52,
                borderRadius: 20,
                backgroundColor: t.brand,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="arrow" size={22} color={t.onBrand} />
            </Tap>
          </View>
        ) : canMessage ? (
          <View style={{flexDirection: 'row', alignItems: 'flex-end', gap: 8}}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`Message ${first}`}
              placeholderTextColor={t.muted}
              multiline
              accessibilityLabel={`Message ${first}`}
              style={[
                type.body,
                {
                  flex: 1,
                  minHeight: 52,
                  maxHeight: 120,
                  paddingHorizontal: 20,
                  paddingTop: 15,
                  paddingBottom: 15,
                  borderRadius: 26,
                  backgroundColor: t.surface,
                  color: t.text,
                },
              ]}
            />
            {!draft.trim() && isFriend ? (
              <Tap
                accessibilityLabel="Record voice note"
                onPress={() => {
                  void beginVoice();
                }}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 20,
                  backgroundColor: t.brand,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="mic" size={22} color={t.onBrand} />
              </Tap>
            ) : null}
            {draft.trim() || !isFriend ? (
              <Tap
                accessibilityLabel="Send"
                disabled={!draft.trim() || sending}
                onPress={send}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 20,
                  backgroundColor: draft.trim() ? t.brand : t.surface2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon
                  name="arrow"
                  size={22}
                  weight={2.3}
                  color={draft.trim() ? t.onBrand : t.muted}
                />
              </Tap>
            ) : null}
          </View>
        ) : !available ? (
          <T v="label" color={t.muted} style={{textAlign: 'center'}}>
            {state?.blockedByMe
              ? 'Blocked'
              : 'Direct interactions are unavailable.'}
          </T>
        ) : isPlaceholder ? (
          <T v="label" color={t.muted} style={{textAlign: 'center'}}>
            {first} hasn't joined yet. Invite them to record direct expenses.
          </T>
        ) : state || person ? (
          <View
            style={{
              padding: 12,
              paddingLeft: 16,
              borderRadius: 24,
              backgroundColor: t.surface,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}>
            <Icon
              name={relation === 'sent' ? 'clock' : 'chat'}
              color={t.muted}
              size={22}
              weight={2.2}
            />
            <T v="label" color={t.muted} style={{flex: 1}}>
              {relation === 'sent'
                ? `Request sent. Messages open once ${first} says yes.`
                : relation === 'received'
                ? `${first} wants to be friends. Say yes to message here.`
                : `Add ${first} as a friend to send messages`}
            </T>
            {relation === 'sent' ? (
              <SmallButton
                label="Cancel"
                tone="outline"
                loading={friendship.busy === id}
                onPress={() => friendship.cancel(id, first)}
              />
            ) : relation === 'received' ? (
              <SmallButton
                label="Accept"
                tone="brand"
                loading={friendship.busy === id}
                onPress={() => friendship.accept(id, first)}
              />
            ) : (
              <SmallButton
                label="Add friend"
                icon="plus"
                loading={friendship.busy === id}
                onPress={() => friendship.add(id, first)}
              />
            )}
          </View>
        ) : null}
      </View>

      <PersonSheet
        person={
          sheet && (person || state)
            ? {
                id,
                name: name || 'Person',
                photo,
                isFriend,
                isPlaceholder,
                relation: relation ?? null,
                parts: state?.parts ?? person?.parts ?? [],
              }
            : null
        }
        inChat
        onClose={() => setSheet(false)}
        onChanged={reload}
      />
      <ReportSheet target={report} onClose={() => setReport(null)} />
    </KeyboardAvoidingView>
  );
};

const DayLabel = ({label}: {label: string}) => {
  const t = useTokens();
  return (
    <View style={{alignItems: 'center', paddingTop: 14, paddingBottom: 6}}>
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 5,
          borderRadius: 14,
          backgroundColor: t.surface2,
        }}>
        <T v="labelSemi" color={t.muted} style={{fontSize: 13}}>
          {label}
        </T>
      </View>
    </View>
  );
};

/**
 * A split or a payment, on the side of whoever paid. A bill someone else paid
 * that you both shared sits in the middle.
 */
const EntryCard = ({
  entry: e,
  me,
  friendId,
  first,
  onPress,
}: {
  entry: Entry;
  me: string;
  friendId: string;
  first: string;
  onPress: () => void;
}) => {
  const t = useTokens();
  const mine = e.paidBy === me;
  const side = {
    alignSelf: mine ? ('flex-end' as const) : ('flex-start' as const),
    marginVertical: 4,
  };
  const corner = mine
    ? {borderBottomRightRadius: 8}
    : {borderBottomLeftRadius: 8};
  const where = e.groupName ?? 'Just you two';

  if (e.kind === 'payment') {
    const [bg, fg] = mine ? [t.brandC, t.onBrandC] : [t.owedC, t.onOwedC];
    return (
      <Tap
        scaleTo={0.97}
        onPress={onPress}
        accessibilityLabel={`${
          mine ? `You paid ${first}` : `${first} paid you`
        } ${rupees(e.amount)}, ${where}`}
        style={[
          side,
          {
            width: 224,
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderRadius: 24,
            ...corner,
            backgroundColor: bg,
            gap: 6,
          },
        ]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Cookie path={TICK} size={28} fill={fg}>
            <Icon name="check" size={15} weight={3} color={bg} />
          </Cookie>
          <T v="labelSemi" color={fg}>
            {mine ? 'You paid' : 'Paid to you'}
          </T>
        </View>
        <T style={[font.display, {fontSize: 34, lineHeight: 38, color: fg}]}>
          {rupees(e.amount)}
        </T>
        <T v="label" color={fg}>
          {where}
        </T>
      </Tap>
    );
  }

  const title = e.description || 'Expense';
  if (!mine && e.paidBy !== friendId) {
    return (
      // A fixed width: shrink-to-fit text here measured near zero on Android
      // and wrapped a letter per line.
      <View style={{marginVertical: 4, marginHorizontal: 28}}>
        <Tap
          scaleTo={0.97}
          onPress={onPress}
          accessibilityLabel={`${firstName(e.paidByName)} paid for ${title}`}
          style={{
            alignSelf: 'stretch',
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 20,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: t.line,
            alignItems: 'center',
            gap: 2,
          }}>
          <T v="labelSemi" style={{textAlign: 'center'}}>
            {firstName(e.paidByName)} paid for {title}, {rupees(e.amount)}
          </T>
          <T
            v="label"
            color={t.muted}
            style={{fontSize: 13, textAlign: 'center'}}>
            {where}, you each had a share
          </T>
        </Tap>
      </View>
    );
  }

  const share = mine ? e.theirShare ?? 0 : e.yourShare;
  return (
    <Tap
      scaleTo={0.97}
      onPress={onPress}
      accessibilityLabel={`${title}, ${rupees(e.amount)}, ${
        mine ? 'you paid' : `${first} paid`
      }`}
      style={[
        side,
        {
          width: 264,
          paddingTop: 14,
          paddingBottom: 12,
          paddingLeft: 16,
          paddingRight: 14,
          borderRadius: 24,
          ...corner,
          backgroundColor: t.surface,
          gap: 10,
        },
      ]}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <Cookie path={TILE} size={40} fill={mine ? t.brandC : t.surface2}>
          <Icon
            name={categoryIcon(e.category)}
            size={19}
            color={mine ? t.onBrandC : t.text}
          />
        </Cookie>
        <View style={{flex: 1, minWidth: 0}}>
          <T v="bodySemi" numberOfLines={1}>
            {title}
          </T>
          <T v="label" color={t.muted} numberOfLines={1} style={{fontSize: 13}}>
            {where}
          </T>
        </View>
      </View>
      <View>
        <T v="label" color={t.muted} style={{fontSize: 13}}>
          {mine ? 'You paid' : `${first} paid`}
        </T>
        <T
          style={[font.display, {fontSize: 30, lineHeight: 34, color: t.text}]}>
          {rupees(e.amount)}
        </T>
      </View>
      {share > 0 ? (
        <View
          style={{
            height: 40,
            paddingHorizontal: 12,
            borderRadius: 14,
            backgroundColor: mine ? t.owedC : t.oweC,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <T v="labelSemi" color={mine ? t.onOwedC : t.onOweC}>
            {mine ? `${first}'s share` : 'Your share'}
          </T>
          <T v="bodyBold" color={mine ? t.onOwedC : t.onOweC}>
            {rupees(share)}
          </T>
        </View>
      ) : null}
    </Tap>
  );
};

export default FriendChat;
