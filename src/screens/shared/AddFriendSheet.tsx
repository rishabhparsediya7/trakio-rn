import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {RelationshipActions, useRelationship} from './RelationshipActions';
import friendsApi, {Relation, Suggestion} from '../../services/friendsApi';
import peopleApi, {FoundPerson} from '../../services/peopleApi';
import {
  Avatar,
  Button,
  Cookie,
  Field,
  Icon,
  SearchField,
  Sheet,
  T,
  Tap,
  cookiePath,
  useSnack,
} from '../../ui';
import {RelationAction, useFriendActions} from './friendActions';

const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** "meera.iyer@x.com" → "Meera Iyer", a starting point for their name. */
const nameFromEmail = (email: string) =>
  email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, '')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());

type Row = {
  id: string;
  name: string;
  first: string;
  photo: string | null;
  sub: string;
  relation: Relation;
  isPlaceholder: boolean;
};

const fromSuggestion = (s: Suggestion): Row => ({
  id: s.id,
  name: s.name,
  first: s.firstName,
  photo: s.profilePicture,
  sub:
    s.relation === 'received'
      ? 'Wants to be friends'
      : s.groups ?? (s.isPlaceholder ? 'Not on Trakio yet' : 'Just you two'),
  relation: s.relation,
  isPlaceholder: s.isPlaceholder,
});

const fromFound = (p: FoundPerson): Row => ({
  id: p.id,
  name: `${p.firstName} ${p.lastName}`.trim(),
  first: p.firstName,
  photo: p.profilePicture,
  sub:
    p.relation === 'received'
      ? 'Wants to be friends'
      : p.email ?? (p.isPlaceholder ? 'Not on Trakio yet' : 'On Trakio'),
  relation: p.relation ?? null,
  isPlaceholder: p.isPlaceholder,
});

/**
 * Add a friend: people you already split with first, then anyone by their
 * full email or phone. An email that isn't on Trakio becomes an invite: they
 * get a link and can review the invitation when they join.
 */
export const AddFriendSheet = ({
  visible,
  onClose,
  onChanged,
}: {
  visible: boolean;
  onClose: () => void;
  onChanged: () => void;
}) => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const [managing, setManaging] = useState<Row | null>(null);
  const relationship = useRelationship(visible ? managing?.id : undefined);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<FoundPerson[] | null>(null);
  const [suggested, setSuggested] = useState<Suggestion[]>([]);
  const [name, setName] = useState('');
  const [inviting, setInviting] = useState(false);
  const [round, setRound] = useState(0);
  const q = query.trim();
  const searching = q.length >= 3;

  const changed = () => {
    setRound(r => r + 1);
    onChanged();
  };
  const act = useFriendActions(changed);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setManaging(null);
      setFound(null);
      return;
    }
    friendsApi
      .getSuggestions()
      .then(setSuggested)
      .catch(() => setSuggested([]));
  }, [visible, round]);

  useEffect(() => {
    if (!searching) {
      setFound(null);
      return;
    }
    const timer = setTimeout(() => {
      peopleApi
        .search(q)
        .then(setFound)
        .catch(() => setFound([]));
    }, 400);
    return () => clearTimeout(timer);
  }, [q, searching, round]);

  useEffect(() => {
    setName(isEmail(q) ? nameFromEmail(q) : '');
  }, [q]);

  const invite = async () => {
    setInviting(true);
    try {
      const {person, result} = await friendsApi.invite(q, name.trim());
      say(
        result === 'invited'
          ? `Invite sent to ${person.firstName}`
          : result === 'friend'
          ? `You and ${person.firstName} are friends now`
          : `Request sent to ${person.firstName}`,
      );
      onChanged();
      onClose();
    } catch (e) {
      say(errorText(e, 'Could not invite them'));
    } finally {
      setInviting(false);
    }
  };

  const action = (row: Row) => (
    <RelationAction
      relation={row.relation}
      isPlaceholder={row.isPlaceholder}
      loading={act.busy === row.id}
      onAdd={() => act.add(row.id, row.first)}
      onAccept={() => act.accept(row.id, row.first)}
    />
  );

  const list = (rows: Row[]) => (
    <View>
      {rows.map((row, i) => (
        <View
          key={row.id}
          style={{
            height: 72,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: t.line,
          }}>
          <Avatar
            id={row.id}
            name={row.name}
            photo={row.photo}
            size={48}
            fill={t.surface2}
            ink={t.text}
          />
          <Tap
            style={{flex: 1, minWidth: 0}}
            accessibilityLabel={`Manage ${row.name}`}
            onPress={() => setManaging(row)}>
            <T v="bodySemi" numberOfLines={1}>
              {row.name}
            </T>
            <T v="label" color={t.muted} numberOfLines={1}>
              {row.sub}
            </T>
          </Tap>
          {action(row)}
        </View>
      ))}
    </View>
  );

  const rows = (found ?? []).map(fromFound);
  // One stranger found by their exact email or number gets a bigger card.
  const single = rows.length === 1 && found?.[0] && !found[0].isKnown;
  const missing =
    isEmail(q) &&
    found !== null &&
    !found.some(p => p.email?.toLowerCase() === q.toLowerCase());

  if (managing)
    return (
      <Sheet
        visible={visible}
        onClose={() => setManaging(null)}
        label={managing.name}>
        <T v="h2">{managing.name}</T>
        <RelationshipActions
          name={managing.first}
          relationship={relationship}
          onChanged={() => {
            setManaging(null);
            changed();
          }}
          onGroup={id => {
            setManaging(null);
            onClose();
            nav.navigate('Group', {groupId: id});
          }}
        />
        <Button
          label="View shared history"
          tone="plain"
          onPress={() => {
            const person = managing;
            setManaging(null);
            onClose();
            nav.navigate('FriendChat', {
              id: person.id,
              name: person.name,
              photo: person.photo,
            });
          }}
        />
        <Button
          label="Back to search"
          tone="plain"
          onPress={() => setManaging(null)}
        />
      </Sheet>
    );

  return (
    <Sheet visible={visible} onClose={onClose} label="Add a friend">
      <View style={{gap: 4}}>
        <T v="h2">Add a friend</T>
        <T v="label" color={t.muted}>
          Friends can message you and see the splits you share.
        </T>
      </View>
      <SearchField
        placeholder="Name, email or phone"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      {!searching && suggested.length > 0 ? (
        <View>
          <T v="labelSemi" color={t.muted} style={{paddingBottom: 4}}>
            Suggested
          </T>
          {list(suggested.slice(0, 5).map(fromSuggestion))}
        </View>
      ) : null}

      {searching && single ? (
        <View
          style={{
            padding: 18,
            gap: 16,
            borderRadius: 28,
            backgroundColor: t.surface2,
          }}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
            <Avatar
              id={rows[0].id}
              name={rows[0].name}
              photo={rows[0].photo}
              size={64}
              fill={t.brandC}
              ink={t.onBrandC}
              textSize={20}
            />
            <View style={{flex: 1, minWidth: 0, gap: 2}}>
              <T v="title" numberOfLines={1}>
                {rows[0].name}
              </T>
              <T v="label" color={t.muted} numberOfLines={1}>
                {rows[0].sub}
              </T>
            </View>
          </View>
          {rows[0].relation === null ? (
            <Button
              label="Send friend request"
              icon="addUser"
              height={56}
              loading={act.busy === rows[0].id}
              onPress={() => act.add(rows[0].id, rows[0].first)}
            />
          ) : (
            <View style={{alignItems: 'center'}}>{action(rows[0])}</View>
          )}
          <Button
            label="Manage relationship"
            tone="plain"
            onPress={() => setManaging(rows[0])}
          />
        </View>
      ) : searching && rows.length > 0 ? (
        list(rows.slice(0, 4))
      ) : null}

      {searching && missing ? (
        <View
          style={{
            padding: 20,
            gap: 14,
            borderRadius: 28,
            backgroundColor: t.brandC,
          }}>
          <Cookie size={56} path={cookiePath(8, 4)} fill={t.onBrandC}>
            <Icon name="mail" color={t.brandC} size={24} weight={2.2} />
          </Cookie>
          <View style={{gap: 6}}>
            <T v="h2" color={t.onBrandC}>
              Not on Trakio yet
            </T>
            <T v="body" color={t.onBrandC}>
              We’ll email them a link to join. You can split with them right
              away. They'll review the invitation and previous expenses when
              they sign up.
            </T>
          </View>
          <Field
            placeholder="Their name"
            value={name}
            onChangeText={setName}
            style={{backgroundColor: t.surface}}
          />
          <Button
            label={`Invite ${name.trim().split(' ')[0] || 'them'}`}
            icon="mail"
            height={56}
            loading={inviting}
            onPress={invite}
          />
        </View>
      ) : null}

      {searching && found !== null && rows.length === 0 && !missing ? (
        <T v="label" color={t.muted} style={{textAlign: 'center'}}>
          No one found. Try their full email or phone number.
        </T>
      ) : null}

      {!searching ? (
        <View
          style={{
            padding: 14,
            borderRadius: 22,
            backgroundColor: t.surface2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          <Icon name="lock" color={t.muted} size={20} weight={2.1} />
          <T v="label" color={t.muted} style={{flex: 1}}>
            Someone new? Type their full email or phone number. We never list
            strangers.
          </T>
        </View>
      ) : null}
    </Sheet>
  );
};
