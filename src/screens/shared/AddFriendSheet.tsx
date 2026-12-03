import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi from '../../services/friendsApi';
import peopleApi, {FoundPerson} from '../../services/peopleApi';
import {Avatar, Button, SearchField, Sheet, T, Tap, useSnack} from '../../ui';

const isEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/**
 * Find someone by their full email or phone and send a friend request. If the
 * email isn't on Trakio yet, they're added as invited so you can split now.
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
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<FoundPerson[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setFound([]);
    }
  }, [visible]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setFound([]);
      return;
    }
    const timer = setTimeout(() => {
      peopleApi
        .search(q)
        .then(setFound)
        .catch(() => setFound([]));
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const request = async (person: FoundPerson) => {
    setBusy(person.id);
    try {
      await friendsApi.sendRequest(person.id);
      say(`Request sent to ${person.firstName}`);
      onChanged();
      onClose();
    } catch (e) {
      say(errorText(e, 'Could not send the request'));
    } finally {
      setBusy(null);
    }
  };

  const invite = async () => {
    setBusy('invite');
    try {
      const person = await peopleApi.invite(query.trim());
      say(
        person.isNew
          ? `${query.trim()} is invited. Split with them any time.`
          : `${person.firstName} is already here`,
      );
      onChanged();
      onClose();
    } catch (e) {
      say(errorText(e, 'Could not invite them'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} label="Add a friend">
      <T v="h2">Add a friend</T>
      <SearchField
        placeholder="Email or phone number"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCapitalize="none"
        keyboardType="email-address"
      />
      {found.length > 0 ? (
        <View
          style={{
            borderRadius: 24,
            backgroundColor: t.surface2,
            overflow: 'hidden',
          }}>
          {found.slice(0, 4).map((p, i) => {
            const name = `${p.firstName} ${p.lastName}`.trim();
            return (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 16,
                  height: 72,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.line,
                }}>
                <Avatar
                  id={p.id}
                  name={name}
                  photo={p.profilePicture}
                  size={44}
                  fill={t.brandC}
                  ink={t.onBrandC}
                />
                <View style={{flex: 1}}>
                  <T v="bodySemi" numberOfLines={1}>
                    {name}
                  </T>
                  {p.email ? (
                    <T v="label" color={t.muted} numberOfLines={1}>
                      {p.email}
                    </T>
                  ) : null}
                </View>
                <Tap
                  onPress={() => request(p)}
                  disabled={!!busy}
                  style={{
                    height: 44,
                    paddingHorizontal: 16,
                    borderRadius: 18,
                    backgroundColor: t.brand,
                    justifyContent: 'center',
                  }}>
                  <T v="labelSemi" color={t.onBrand}>
                    Add
                  </T>
                </Tap>
              </View>
            );
          })}
        </View>
      ) : null}
      {isEmail(query) &&
      !found.some(
        p => p.email?.toLowerCase() === query.trim().toLowerCase(),
      ) ? (
        <Button
          label={`Invite ${query.trim()}`}
          tone="tonal"
          icon="plus"
          onPress={invite}
          loading={busy === 'invite'}
        />
      ) : (
        <T v="label" color={t.muted} style={{textAlign: 'center'}}>
          Type their full email or phone number. People you share a group with
          show up by name.
        </T>
      )}
    </Sheet>
  );
};
