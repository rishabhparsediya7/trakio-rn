import React, {useState} from 'react';
import {View} from 'react-native';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import {Relation} from '../../services/friendsApi';
import splitApi from '../../services/splitApi';
import {
  Avatar,
  Button,
  ButtonRow,
  Icon,
  IconButton,
  Sheet,
  SlideToConfirm,
  SmallButton,
  T,
  firstName,
  rupees,
  useSnack,
} from '../../ui';
import {DoneChip, useFriendActions} from './friendActions';
import {RelationshipActions, useRelationship} from './RelationshipActions';
import {ReportPerson} from './ReportSheet';
import {look} from './look';

export interface SheetPerson {
  id: string;
  name: string;
  photo?: string | null;
  isFriend?: boolean;
  isPlaceholder?: boolean;
  /** Where you stand as friends; leave out where it isn't known. */
  relation?: Relation;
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
  onEven,
}: {
  person: SheetPerson | null;
  groupId?: string;
  /** Opened from the chat with this person: no button back to it. */
  inChat?: boolean;
  onClose: () => void;
  onChanged: () => void;
  /** Everything between the two of you was just settled. */
  onEven?: (id: string) => void;
}) => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const [busy, setBusy] = useState(false);
  const [reminded, setReminded] = useState<Record<string, boolean>>({});
  // What you just did here, until the list behind the sheet reloads.
  const [asked, setAsked] = useState<Record<string, Relation>>({});
  const relationship = useRelationship(person?.id);
  const friendship = useFriendActions(() => {
    relationship.reload();
    onChanged();
  });

  if (!person) {
    return (
      <Sheet visible={false} onClose={onClose}>
        {null}
      </Sheet>
    );
  }

  const allParts = relationship.data?.parts ?? person.parts;
  const parts = groupId
    ? allParts.filter(p => p.groupId === groupId)
    : allParts;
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
      if (!groupId) {
        onEven?.(person.id);
      }
      say(
        groupId && parts[0]?.groupName
          ? `Settled in ${parts[0].groupName}`
          : `Even with ${name}`,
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

  const state = relationship.data;
  const relation = state
    ? state.relation
    : person.id in asked
    ? asked[person.id]
    : person.relation ?? null;
  const isFriend = state ? state.isFriend : person.isFriend;
  const available = state?.available !== false;
  const showFriendship =
    available &&
    (state !== null || person.relation !== undefined) &&
    !isFriend &&
    relation !== 'friend';
  const together = person.parts.find(p => p.groupName)?.groupName;
  const friendshipText =
    relation === 'received'
      ? {title: `${name} wants to be friends`, hint: 'Say yes to message here'}
      : relation === 'sent'
      ? person.isPlaceholder
        ? {
            title: 'Invited',
            hint: 'They can review the invitation after joining',
          }
        : {title: 'Request sent', hint: `Waiting on ${name}`}
      : person.isPlaceholder
      ? {title: 'Not on Trakio yet', hint: 'Invite them by email'}
      : {
          title: 'Not friends yet',
          hint: together
            ? `You’re in ${together} together`
            : 'Friends can message each other',
        };
  const working = friendship.busy === person.id;
  const friendshipAction =
    relation === 'received' ? (
      <SmallButton
        label="Accept"
        tone="brand"
        loading={working}
        onPress={async () => {
          (await friendship.accept(person.id, name)) &&
            setAsked(a => ({...a, [person.id]: 'friend'}));
        }}
      />
    ) : relation === 'sent' ? (
      person.isPlaceholder ? (
        <DoneChip label="Invited" icon="mail" />
      ) : (
        <SmallButton
          label="Cancel"
          tone="outline"
          loading={working}
          onPress={async () => {
            (await friendship.cancel(person.id, name)) &&
              setAsked(a => ({...a, [person.id]: null}));
          }}
        />
      )
    ) : (
      <SmallButton
        label={person.isPlaceholder ? 'Invite' : 'Add'}
        icon={person.isPlaceholder ? 'mail' : 'plus'}
        loading={working}
        onPress={async () => {
          (await friendship.add(person.id, name)) &&
            setAsked(a => ({...a, [person.id]: 'sent'}));
        }}
      />
    );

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

      {showFriendship ? (
        <View
          style={{
            padding: 14,
            paddingLeft: 16,
            borderRadius: 24,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: t.line,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 16,
              backgroundColor: t.brandC,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon name="addUser" color={t.onBrandC} size={22} weight={2.2} />
          </View>
          <View style={{flex: 1, minWidth: 0}}>
            <T v="bodySemi" numberOfLines={1}>
              {friendshipText.title}
            </T>
            <T v="label" color={t.muted} numberOfLines={1}>
              {friendshipText.hint}
            </T>
          </View>
          {friendshipAction}
        </View>
      ) : null}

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
            disabled={!available || reminded[person.id] || busy}
            onPress={remind}
          />
          <Button
            label="They paid me"
            tone="plain"
            onPress={settle}
            loading={busy}
          />
        </ButtonRow>
      ) : parts.some(p => p.amount !== 0) ? (
        <Button
          label="Clear offsetting balances"
          loading={busy}
          onPress={settle}
        />
      ) : groupId ||
        isFriend ||
        relation === 'friend' ||
        (available && person.isPlaceholder && relation === 'sent') ? (
        <Button
          label="Start a split"
          onPress={() => {
            onClose();
            nav.navigate(
              'NewSplit',
              groupId ? {groupId} : {friendIds: [person.id]},
            );
          }}
        />
      ) : null}
      <RelationshipActions
        name={name}
        relationship={relationship}
        onChanged={() => {
          onClose();
          onChanged();
        }}
        onGroup={id => {
          onClose();
          nav.navigate('Group', {groupId: id});
        }}
      />
      {/* Outside RelationshipActions, so it stays when Block is unavailable. */}
      {person.isPlaceholder || state?.isPlaceholder ? null : (
        <ReportPerson
          key={person.id}
          person={{id: person.id, name: person.name}}
        />
      )}
    </Sheet>
  );
};
