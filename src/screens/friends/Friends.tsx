import React, {useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi, {FriendBalance} from '../../services/friendsApi';
import socket from '../../utils/socket';
import {
  Avatar,
  Burst,
  Button,
  Card,
  Confetti,
  Empty,
  Header,
  Loading,
  Screen,
  SearchField,
  Sheet,
  SectionLabel,
  SmallButton,
  T,
  Tap,
  rupees,
  timeAgo,
  shortDate,
} from '../../ui';
import {AddFriendSheet} from '../shared/AddFriendSheet';
import {useFriendActions} from '../shared/friendActions';
import {InviteCard} from '../shared/FirstRun';
import {look} from '../shared/look';
import {PersonSheet, SheetPerson} from '../shared/PersonSheet';

/** Everyone you split with, and where you stand with each. */
const Friends = () => {
  const t = useTokens();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<SheetPerson | null>(null);
  const [adding, setAdding] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const root = useRef<View>(null);
  const pictures = useRef<Record<string, View | null>>({});

  const people = useLoad(() => friendsApi.getPeople());
  const requests = useLoad(() => friendsApi.getRequests());

  const reload = () => {
    people.reload();
    requests.reload();
  };

  const act = useFriendActions(reload);
  const refreshPeople = people.reload,
    refreshRequests = requests.reload;
  useEffect(() => {
    const refresh = () => {
      refreshPeople();
      refreshRequests();
    };
    socket.on('relationships_changed', refresh);
    return () => {
      socket.off('relationships_changed', refresh);
    };
  }, [refreshPeople, refreshRequests]);

  // Confetti from the friend's picture, once you two are even. It waits for the
  // fresh list, because settling moves them to another row.
  const even = useRef<{id: string; at: number} | null>(null);
  useEffect(() => {
    const done = even.current;
    even.current = null;
    if (!done || Date.now() - done.at > 4000) {
      return;
    }
    requestAnimationFrame(() => {
      const screen = root.current;
      const picture = pictures.current[done.id];
      if (!screen || !picture) {
        return;
      }
      screen.measure((_x, _y, _w, height) =>
        picture.measureLayout(screen, (x, y, w, h) =>
          setBurst({
            x: x + w / 2,
            // Still in view when the row itself is further down the list.
            y: Math.max(80, Math.min(height - 200, y + h / 2)),
            key: Date.now(),
          }),
        ),
      );
    });
  }, [people.data]);

  const q = query.trim().toLowerCase();
  const nobody = !!people.data && people.data.people.length === 0;
  const list = (people.data?.people ?? []).filter(
    p => !q || p.name.toLowerCase().includes(q),
  );
  const received = requests.data?.received ?? [];
  const sent = requests.data?.sent ?? [];
  const reviewing = received.find(r => r.friendId === reviewId && !!r.review);

  const context = (p: FriendBalance) => {
    const groups = p.parts
      .map(x => x.groupName)
      .filter(Boolean)
      .join(', ');
    if (p.isFriend) return groups ? `Friend · ${groups}` : 'Friend';
    if (p.isPlaceholder) return 'Invited';
    if (p.relation === 'sent')
      return groups ? `Request pending · ${groups}` : 'Request pending';
    return groups ? `Group member · ${groups}` : 'Previous expenses';
  };

  return (
    <View ref={root} collapsable={false} style={{flex: 1}}>
      <Screen
        bottomSpace={128}
        gap={12}
        refreshing={people.refreshing}
        onRefresh={() => {
          people.reload(true);
          requests.reload();
        }}>
        <Header
          title="Friends"
          big
          right={
            <Button
              label="Add"
              icon="addUser"
              tone="tonal"
              height={52}
              onPress={() => setAdding(true)}
            />
          }
        />
        {nobody ? (
          <InviteCard onDone={reload} onSearch={() => setAdding(true)} />
        ) : (
          <SearchField
            placeholder="Search friends"
            value={query}
            onChangeText={setQuery}
          />
        )}

        {received.length + sent.length > 0 && !q ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 4,
                paddingTop: 4,
              }}>
              <T v="bodySemi" color={t.muted}>
                Requests
              </T>
              <View
                style={{
                  minWidth: 22,
                  height: 22,
                  paddingHorizontal: 6,
                  borderRadius: 11,
                  backgroundColor: received.length ? t.brand : t.surface2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <T v="labelSemi" color={received.length ? t.onBrand : t.text}>
                  {received.length + sent.length}
                </T>
              </View>
            </View>
            <Card>
              {received.map((r, i) => {
                const name = `${r.firstName} ${r.lastName}`.trim();
                return (
                  <View
                    key={r.friendId}
                    style={{
                      padding: 16,
                      gap: 12,
                      borderTopWidth: i ? 1 : 0,
                      borderTopColor: t.line,
                    }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                      }}>
                      <Avatar
                        id={r.friendId}
                        name={name}
                        photo={r.profilePicture}
                        size={48}
                        fill={t.brandC}
                        ink={t.onBrandC}
                      />
                      <View style={{flex: 1, minWidth: 0}}>
                        <T v="bodySemi" numberOfLines={1}>
                          {name}
                        </T>
                        <T v="label" color={t.muted} numberOfLines={1}>
                          {r.review
                            ? 'Invited you · previous expenses'
                            : 'Wants to be friends'}
                          {r.createdAt
                            ? `, ${timeAgo(r.createdAt).toLowerCase()}`
                            : ''}
                        </T>
                      </View>
                    </View>
                    <View style={{flexDirection: 'row', gap: 8}}>
                      <SmallButton
                        label={r.review ? 'Review' : 'Accept'}
                        tone="brand"
                        grow
                        loading={act.busy === r.friendId}
                        onPress={() =>
                          r.review
                            ? setReviewId(r.friendId)
                            : act.accept(r.friendId, r.firstName)
                        }
                      />
                      <SmallButton
                        label={r.review ? 'Decline' : 'Not now'}
                        tone="plain"
                        grow
                        onPress={() => act.decline(r.friendId)}
                      />
                    </View>
                  </View>
                );
              })}
              {sent.map((r, i) => {
                const name = `${r.firstName} ${r.lastName}`.trim();
                return (
                  <View
                    key={r.friendId}
                    style={{
                      paddingHorizontal: 16,
                      height: 76,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      borderTopWidth: received.length + i ? 1 : 0,
                      borderTopColor: t.line,
                    }}>
                    <Avatar
                      id={r.friendId}
                      name={name}
                      photo={r.profilePicture}
                      size={48}
                      fill={t.surface2}
                      ink={t.text}
                    />
                    <View style={{flex: 1, minWidth: 0}}>
                      <T v="bodySemi" numberOfLines={1}>
                        {name}
                      </T>
                      <T v="label" color={t.muted} numberOfLines={1}>
                        {r.isPlaceholder
                          ? 'Invited, not on Trakio yet'
                          : 'You asked, waiting on them'}
                      </T>
                    </View>
                    {r.isPlaceholder ? (
                      <SmallButton
                        label="Resend"
                        tone="outline"
                        loading={act.busy === r.friendId}
                        onPress={() => act.add(r.friendId, r.firstName)}
                      />
                    ) : (
                      <SmallButton
                        label="Cancel"
                        tone="outline"
                        loading={act.busy === r.friendId}
                        onPress={() => act.cancel(r.friendId, r.firstName)}
                      />
                    )}
                  </View>
                );
              })}
            </Card>
            {people.data && !nobody ? (
              <SectionLabel>Your people</SectionLabel>
            ) : null}
          </>
        ) : null}

        {!people.data ? (
          <Loading />
        ) : nobody ? null : (
          <Card>
            {list.map((p, i) => {
              const L = look(t, p.balance);
              return (
                <Tap
                  key={p.friendId}
                  scaleTo={0.98}
                  onPress={() =>
                    setOpen({
                      id: p.friendId,
                      name: p.name,
                      photo: p.image,
                      isFriend: p.isFriend,
                      isPlaceholder: p.isPlaceholder,
                      relation: p.relation,
                      parts: p.parts,
                    })
                  }
                  style={{
                    height: 84,
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <View
                    collapsable={false}
                    ref={el => {
                      pictures.current[p.friendId] = el;
                    }}>
                    <Avatar
                      id={p.friendId}
                      name={p.name}
                      photo={p.image}
                      size={52}
                      fill={L.fill}
                      ink={L.ink}
                      textSize={16}
                    />
                  </View>
                  <View style={{flex: 1, minWidth: 0}}>
                    <T v="bodySemi" numberOfLines={1}>
                      {p.name}
                    </T>
                    <T v="label" color={t.muted} numberOfLines={1}>
                      {context(p)}
                    </T>
                  </View>
                  <View style={{alignItems: 'flex-end'}}>
                    <T v="title" color={L.tone}>
                      {p.balance === 0 ? 'Even' : rupees(p.balance)}
                    </T>
                    {p.balance !== 0 ? (
                      <T v="label" color={L.tone}>
                        {p.balance > 0 ? 'owes you' : 'you owe'}
                      </T>
                    ) : null}
                  </View>
                </Tap>
              );
            })}
            {list.length === 0 && !nobody ? (
              q ? (
                <Empty title="No one by that name" />
              ) : (
                <Empty
                  title="No friends yet"
                  hint="Add a friend by email or phone, or invite someone to Trakio."
                />
              )
            ) : null}
          </Card>
        )}

        <PersonSheet
          person={open}
          onClose={() => setOpen(null)}
          onChanged={reload}
          onEven={id => {
            even.current = {id, at: Date.now()};
          }}
        />
        {reviewing?.review && (
          <Sheet
            visible
            onClose={() => setReviewId(null)}
            label="Review invitation">
            <T v="h2">{reviewing.firstName} invited you</T>
            <T v="body">
              Review the expenses and payments recorded before you joined.
              Accepting adds them to your account and establishes your
              friendship.
            </T>
            <T v="h1">
              {reviewing.review.balance < 0
                ? `You owe ${rupees(reviewing.review.balance)}`
                : reviewing.review.balance > 0
                ? `You are owed ${rupees(reviewing.review.balance)}`
                : 'Even'}
            </T>
            {reviewing.review.entries.map(entry => (
              <View key={`${entry.kind}-${entry.id}`} style={{gap: 3}}>
                <T v="bodySemi">
                  {entry.description} · {rupees(entry.amount)}
                </T>
                {!!entry.paidByName && (
                  <T v="label" color={t.muted}>
                    Paid by {entry.paidByName}
                    {entry.date ? ` · ${shortDate(entry.date)}` : ''}
                  </T>
                )}
                <T v="label" color={t.muted}>
                  {!entry.active
                    ? 'Removed'
                    : entry.kind === 'payment'
                    ? entry.yourEffect > 0
                      ? `You paid ${rupees(entry.amount)}`
                      : `You received ${rupees(entry.amount)}`
                    : entry.yourEffect < 0
                    ? `You owe ${rupees(entry.yourEffect)}`
                    : entry.yourEffect > 0
                    ? `You are owed ${rupees(entry.yourEffect)}`
                    : 'No balance change'}
                </T>
              </View>
            ))}
            <Button
              label="Accept invitation"
              loading={act.busy === reviewing.friendId}
              onPress={async () => {
                if (
                  await act.accept(
                    reviewing.friendId,
                    reviewing.firstName,
                    reviewing.review!.token,
                  )
                )
                  setReviewId(null);
                else requests.reload();
              }}
            />
            <Button
              label="Decline"
              tone="plain"
              onPress={async () => {
                if (await act.decline(reviewing.friendId)) setReviewId(null);
              }}
            />
          </Sheet>
        )}
        <AddFriendSheet
          visible={adding}
          onClose={() => setAdding(false)}
          onChanged={reload}
        />
      </Screen>
      <Confetti burst={burst} />
    </View>
  );
};

export default Friends;
