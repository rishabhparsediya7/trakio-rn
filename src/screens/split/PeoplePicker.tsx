import React, {useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi from '../../services/friendsApi';
import groupApi, {GroupListItem} from '../../services/groupApi';
import peopleApi, {FoundPerson} from '../../services/peopleApi';
import {
  Avatar,
  Card,
  Cookie,
  Icon,
  SearchField,
  SectionLabel,
  T,
  Tap,
  groupIcon,
  groupShape,
  useSnack,
} from '../../ui';

export interface PickPerson {
  id: string;
  name: string;
  photo?: string | null;
  isPlaceholder?: boolean;
}

/** A person in the list, with where you know them from. */
type Row = PickPerson & {sub?: string};

const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

const Tick = ({on, round}: {on: boolean; round?: boolean}) => {
  const t = useTokens();
  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: round ? 14 : 10,
        borderWidth: 2,
        borderColor: on ? t.brand : t.muted,
        backgroundColor: on ? t.brand : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {on ? (
        <Icon name="check" size={16} color={t.onBrand} weight={2.6} />
      ) : null}
    </View>
  );
};

/**
 * Search groups, people you know, or anyone by full email or phone, and invite
 * an email that isn't on Trakio yet. A split is with one group or with people,
 * never both, so picking one clears the other. Leave out `onGroup` to pick
 * people only.
 */
export const PeoplePicker = ({
  selected,
  onChange,
  group,
  onGroup,
}: {
  selected: PickPerson[];
  onChange: (people: PickPerson[]) => void;
  group?: GroupListItem | null;
  onGroup?: (group: GroupListItem | null) => void;
}) => {
  const t = useTokens();
  const say = useSnack();
  const {user} = useAuth();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<FoundPerson[]>([]);
  const [inviting, setInviting] = useState(false);

  const people = useLoad(() => friendsApi.getPeople());
  const groups = useLoad(() =>
    onGroup ? groupApi.list() : Promise.resolve([] as GroupListItem[]),
  );

  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (q.length < 3) {
      setFound([]);
      return;
    }
    const timer = setTimeout(() => {
      peopleApi
        .search(q)
        .then(setFound)
        .catch(() => setFound([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  const known: Row[] = useMemo(() => {
    const list: Row[] = (people.data?.people ?? []).map(p => ({
      id: p.friendId,
      name: p.name,
      photo: p.image,
      isPlaceholder: p.isPlaceholder,
      sub: p.parts.map(x => x.groupName ?? 'Just you two').join(', '),
    }));
    const extra = found
      .filter(f => f.id !== user.userId && !list.some(p => p.id === f.id))
      .map(f => ({
        id: f.id,
        name: `${f.firstName} ${f.lastName}`.trim(),
        photo: f.profilePicture,
        isPlaceholder: f.isPlaceholder,
        sub: f.email ?? '',
      }));
    return [...list, ...extra];
  }, [people.data, found, user.userId]);

  const shownPeople = known.filter(
    p =>
      !q || p.name.toLowerCase().includes(q) || found.some(f => f.id === p.id),
  );
  const shownGroups = (groups.data ?? []).filter(
    g => !q || g.name.toLowerCase().includes(q),
  );
  const isPicked = (id: string) => selected.some(p => p.id === id);

  const toggle = (p: PickPerson) => {
    onGroup?.(null);
    onChange(
      isPicked(p.id)
        ? selected.filter(s => s.id !== p.id)
        : [
            ...selected,
            {
              id: p.id,
              name: p.name,
              photo: p.photo,
              isPlaceholder: p.isPlaceholder,
            },
          ],
    );
  };

  const pickGroup = (g: GroupListItem) => {
    if (!onGroup) {return;}
    onChange([]);
    onGroup(group?.id === g.id ? null : g);
  };

  const exact =
    found.some(f => f.email?.toLowerCase() === q) ||
    known.some(p => p.sub?.toLowerCase() === q);
  const canInvite = isEmail(q) && !exact;

  const invite = async () => {
    setInviting(true);
    try {
      const p = await peopleApi.invite(query.trim());
      const person = {
        id: p.id,
        name: `${p.firstName} ${p.lastName}`.trim(),
        photo: p.profilePicture,
        isPlaceholder: p.isPlaceholder,
      };
      onGroup?.(null);
      if (!isPicked(person.id)) {onChange([...selected, person]);}
      setQuery('');
      if (p.isNew) {say(`${person.name} is invited. They’ll get an email.`);}
    } catch (e) {
      say(errorText(e, 'Could not invite them'));
    } finally {
      setInviting(false);
    }
  };

  return (
    <>
      <SearchField
        placeholder={
          onGroup ? 'Search groups, people or email' : 'Search people or email'
        }
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
      />

      {selected.length > 0 ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 6}}>
          {selected.map(p => (
            <Tap
              key={p.id}
              accessibilityLabel={`Remove ${p.name}`}
              onPress={() => toggle(p)}
              style={{
                height: 44,
                paddingLeft: 18,
                paddingRight: 12,
                borderRadius: 22,
                backgroundColor: t.brandC,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}>
              <T v="bodySemi" color={t.onBrandC}>
                {p.name.split(' ')[0]}
              </T>
              <Icon name="close" size={18} color={t.onBrandC} weight={2.4} />
            </Tap>
          ))}
        </View>
      ) : null}

      {onGroup && shownGroups.length > 0 ? (
        <>
          <SectionLabel>Groups</SectionLabel>
          <Card>
            {shownGroups.map((g, i) => {
              const on = group?.id === g.id;
              return (
                <Tap
                  key={g.id}
                  scaleTo={0.98}
                  accessibilityState={{selected: on}}
                  onPress={() => pickGroup(g)}
                  style={{
                    height: 76,
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <Cookie
                    path={groupShape(g.type)}
                    size={48}
                    fill={on ? t.brand : t.brandC}>
                    <Icon
                      name={groupIcon(g.type)}
                      size={22}
                      color={on ? t.onBrand : t.onBrandC}
                    />
                  </Cookie>
                  <View style={{flex: 1}}>
                    <T v="bodySemi" numberOfLines={1}>
                      {g.name}
                    </T>
                    <T v="label" color={t.muted}>
                      {g.memberCount} people
                    </T>
                  </View>
                  <Tick on={on} round />
                </Tap>
              );
            })}
          </Card>
        </>
      ) : null}

      {shownPeople.length > 0 ? (
        <>
          <SectionLabel>People</SectionLabel>
          <Card>
            {shownPeople.map((p, i) => {
              const on = isPicked(p.id);
              return (
                <Tap
                  key={p.id}
                  scaleTo={0.98}
                  accessibilityState={{selected: on}}
                  onPress={() => toggle(p)}
                  style={{
                    height: 72,
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <Avatar
                    id={p.id}
                    name={p.name}
                    photo={p.photo}
                    size={48}
                    fill={on ? t.brandC : t.surface2}
                    ink={on ? t.onBrandC : t.text}
                  />
                  <View style={{flex: 1, minWidth: 0}}>
                    <T v="bodySemi" numberOfLines={1}>
                      {p.name}
                    </T>
                    <T v="label" color={t.muted} numberOfLines={1}>
                      {p.sub || (p.isPlaceholder ? 'Invited' : 'Friend')}
                    </T>
                  </View>
                  <Tick on={on} />
                </Tap>
              );
            })}
          </Card>
        </>
      ) : null}

      {canInvite ? (
        <Tap
          onPress={invite}
          disabled={inviting}
          style={{
            height: 64,
            paddingHorizontal: 20,
            borderRadius: 28,
            backgroundColor: t.brandC,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          <Icon name="plus" size={22} color={t.onBrandC} />
          <T
            v="bodySemi"
            color={t.onBrandC}
            numberOfLines={1}
            style={{flex: 1}}>
            Invite “{query.trim()}”
          </T>
        </Tap>
      ) : null}

      {q && !shownPeople.length && !shownGroups.length && !canInvite ? (
        <T v="body" color={t.muted} style={{textAlign: 'center', padding: 24}}>
          Nobody found. Type their full email to invite them.
        </T>
      ) : null}
    </>
  );
};
