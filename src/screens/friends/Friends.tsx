import React, {useState} from 'react';
import {View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi, {FriendBalance} from '../../services/friendsApi';
import {
  Avatar,
  Card,
  Empty,
  Header,
  IconButton,
  Loading,
  Screen,
  SearchField,
  SectionLabel,
  T,
  Tap,
  rupees,
  useSnack,
} from '../../ui';
import {AddFriendSheet} from '../shared/AddFriendSheet';
import {InviteCard} from '../shared/FirstRun';
import {look} from '../shared/look';
import {PersonSheet, SheetPerson} from '../shared/PersonSheet';

/** Everyone you split with, and where you stand with each. */
const Friends = () => {
  const t = useTokens();
  const say = useSnack();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<SheetPerson | null>(null);
  const [adding, setAdding] = useState(false);

  const people = useLoad(() => friendsApi.getPeople());
  const requests = useLoad(() => friendsApi.getRequests());

  const reload = () => {
    people.reload();
    requests.reload();
  };

  const respond = async (friendId: string, action: 'accept' | 'reject') => {
    try {
      await friendsApi.respond(friendId, action);
      reload();
    } catch (e) {
      say(errorText(e, 'Could not answer the request'));
    }
  };

  const q = query.trim().toLowerCase();
  const nobody = !!people.data && people.data.people.length === 0;
  const list = (people.data?.people ?? []).filter(
    p => !q || p.name.toLowerCase().includes(q),
  );
  const received = requests.data?.received ?? [];
  const sent = requests.data?.sent ?? [];

  const context = (p: FriendBalance) =>
    p.parts.map(x => x.groupName ?? 'Just you two').join(', ') ||
    (p.isPlaceholder
      ? 'Invited'
      : p.isFriend
      ? 'No splits yet'
      : 'In your groups');

  return (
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
          <IconButton
            icon="plus"
            tone="tonal"
            size={52}
            label="Add a friend"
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

      {received.length > 0 ? (
        <>
          <SectionLabel>Requests</SectionLabel>
          <Card>
            {received.map((r, i) => {
              const name = `${r.firstName} ${r.lastName}`.trim();
              return (
                <View
                  key={r.friendId}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingHorizontal: 18,
                    height: 80,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <Avatar
                    id={r.friendId}
                    name={name}
                    photo={r.profilePicture}
                    size={48}
                    fill={t.brandC}
                    ink={t.onBrandC}
                  />
                  <T v="bodySemi" style={{flex: 1}} numberOfLines={1}>
                    {name}
                  </T>
                  <Tap
                    onPress={() => respond(r.friendId, 'reject')}
                    style={{
                      height: 44,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      backgroundColor: t.surface2,
                      justifyContent: 'center',
                    }}>
                    <T v="labelSemi">Not now</T>
                  </Tap>
                  <Tap
                    onPress={() => respond(r.friendId, 'accept')}
                    style={{
                      height: 44,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      backgroundColor: t.brand,
                      justifyContent: 'center',
                    }}>
                    <T v="labelSemi" color={t.onBrand}>
                      Accept
                    </T>
                  </Tap>
                </View>
              );
            })}
          </Card>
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
                <Avatar
                  id={p.friendId}
                  name={p.name}
                  photo={p.image}
                  size={52}
                  fill={L.fill}
                  ink={L.ink}
                  textSize={16}
                />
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
                hint="Add someone by email or phone, or split with them right away."
              />
            )
          ) : null}
        </Card>
      )}

      {sent.length > 0 && !q ? (
        <T v="label" color={t.muted} style={{paddingHorizontal: 4}}>
          Waiting on {sent.map(s => s.firstName).join(', ')} to accept.
        </T>
      ) : null}

      <PersonSheet
        person={open}
        onClose={() => setOpen(null)}
        onChanged={reload}
      />
      <AddFriendSheet
        visible={adding}
        onClose={() => setAdding(false)}
        onChanged={reload}
      />
    </Screen>
  );
};

export default Friends;
