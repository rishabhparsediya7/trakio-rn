import React, {useState} from 'react';
import {View} from 'react-native';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import splitApi from '../../services/splitApi';
import {
  Avatar,
  Button,
  ButtonRow,
  IconButton,
  Sheet,
  SlideToConfirm,
  T,
  firstName,
  rupees,
  useSnack,
} from '../../ui';
import {look} from './look';

export interface SheetPerson {
  id: string;
  name: string;
  photo?: string | null;
  isFriend?: boolean;
  isPlaceholder?: boolean;
  /** Each place you have a balance with them. Above zero: they owe you. */
  parts: {groupId: string | null; groupName: string | null; amount: number}[];
}

/**
 * Where you stand with one person, and the one thing to do about it: settle
 * what you owe, remind or mark paid what they owe, or start a split.
 * With `groupId` it only covers that group.
 */
export const PersonSheet = ({
  person,
  groupId,
  inChat,
  onClose,
  onChanged,
}: {
  person: SheetPerson | null;
  groupId?: string;
  /** Opened from the chat with this person: no button back to it. */
  inChat?: boolean;
  onClose: () => void;
  onChanged: () => void;
}) => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const [busy, setBusy] = useState(false);
  const [reminded, setReminded] = useState<Record<string, boolean>>({});

  if (!person) {
    return (
      <Sheet visible={false} onClose={onClose}>
        {null}
      </Sheet>
    );
  }

  const parts = groupId
    ? person.parts.filter(p => p.groupId === groupId)
    : person.parts;
  const balance =
    Math.round(parts.reduce((sum, p) => sum + p.amount * 100, 0)) / 100;
  const L = look(t, balance);
  const name = firstName(person.name);

  const settle = async () => {
    setBusy(true);
    try {
      const {batchId} = await splitApi.settle({
        friendId: person.id,
        ...(groupId ? {groupId} : {}),
      });
      onClose();
      onChanged();
      say(
        parts.length > 1 || !parts[0]?.groupName
          ? `Even with ${name}`
          : `Settled in ${parts[0].groupName}`,
        async () => {
          try {
            await splitApi.undoSettle(batchId);
          } finally {
            onChanged();
          }
        },
      );
    } catch (e) {
      say(errorText(e, 'Could not record the payment'));
    } finally {
      setBusy(false);
    }
  };

  const remind = async () => {
    setBusy(true);
    try {
      await splitApi.remind(person.id);
      setReminded(r => ({...r, [person.id]: true}));
      onClose();
      say(`Reminder sent to ${name}`);
    } catch (e: any) {
      if (e?.response?.status === 429) {
        setReminded(r => ({...r, [person.id]: true}));
      }
      say(errorText(e, 'Could not send the reminder'));
    } finally {
      setBusy(false);
    }
  };

  const openChat = () => {
    onClose();
    nav.navigate('FriendChat', {
      id: person.id,
      name: person.name,
      photo: person.photo ?? null,
    });
  };

  const line =
    balance > 0
      ? `${person.name} owes you`
      : balance < 0
      ? `You owe ${person.name}`
      : `You and ${person.name} are`;

  return (
    <Sheet visible onClose={onClose} label={person.name}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
        <Avatar
          id={person.id}
          name={person.name}
          photo={person.photo}
          size={84}
          fill={L.fill}
          ink={L.ink}
          textSize={28}
        />
        <View style={{flex: 1}}>
          <T v="body" color={t.muted}>
            {line}
          </T>
          <T v="h1">{balance === 0 ? 'Even' : rupees(balance)}</T>
        </View>
        {inChat ? null : (
          <IconButton
            icon="chat"
            label={`Everything with ${name}, as a chat`}
            size={52}
            onPress={openChat}
          />
        )}
      </View>

      {parts.length > 0 ? (
        <View
          style={{
            borderRadius: 24,
            backgroundColor: t.surface2,
            paddingHorizontal: 18,
            paddingVertical: 4,
          }}>
          {parts.map((p, i) => (
            <View
              key={p.groupId ?? 'direct'}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                height: 52,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: t.line,
              }}>
              <T v="body">{p.groupName ?? 'Just you two'}</T>
              <T v="bodyBold">{rupees(p.amount, {sign: true})}</T>
            </View>
          ))}
        </View>
      ) : null}

      {balance < 0 ? (
        <View style={{gap: 10}}>
          <SlideToConfirm
            label="Slide when you've paid"
            accessibilityLabel={`Mark ${rupees(balance)} to ${name} as paid`}
            onConfirm={settle}
          />
          <T v="label" color={t.muted} style={{textAlign: 'center'}}>
            Pay in any app, then slide to mark it settled.
          </T>
        </View>
      ) : balance > 0 ? (
        <ButtonRow>
          <Button
            label={reminded[person.id] ? 'Reminded' : 'Remind'}
            tone={reminded[person.id] ? 'plain' : 'brand'}
            disabled={reminded[person.id] || busy}
            onPress={remind}
          />
          <Button
            label="They paid me"
            tone="plain"
            onPress={settle}
            loading={busy}
          />
        </ButtonRow>
      ) : (
        <Button
          label="Start a split"
          onPress={() => {
            onClose();
            nav.navigate('NewSplit', {friendIds: [person.id]});
          }}
        />
      )}
    </Sheet>
  );
};
