import React, {useState} from 'react';
import {View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi, {Relation} from '../../services/friendsApi';
import {Icon, IconName, SmallButton, T, useSnack} from '../../ui';

/**
 * Asking, accepting, declining and cancelling friend requests, with the
 * snackbar that tells you what happened. `busy` is the id being worked on.
 */
export const useFriendActions = (onChanged: () => void) => {
  const say = useSnack();
  const [busy, setBusy] = useState<string | null>(null);

  /** Resolves true when it worked; a failure is shown in the snackbar. */
  const run = async (id: string, work: () => Promise<void>, failed: string) => {
    setBusy(id);
    try {
      await work();
      onChanged();
      return true;
    } catch (e) {
      say(errorText(e, failed));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const cancel = (id: string, first: string, invited = false) =>
    run(
      id,
      async () => {
        await friendsApi.cancel(id);
        say(invited ? `Invite to ${first} cancelled` : 'Request cancelled');
      },
      'Could not cancel the request',
    );

  return {
    busy,
    /** Ask to be friends; for someone not on Trakio this (re)sends the invite. */
    add: (id: string, first: string) =>
      run(
        id,
        async () => {
          const result = await friendsApi.sendRequest(id);
          if (result === 'friend') {
            say(`You and ${first} are friends now`);
          } else if (result === 'invited') {
            say(`Invite sent to ${first}`);
          } else {
            say(`Request sent to ${first}`, () => cancel(id, first));
          }
        },
        'Could not send the request',
      ),
    accept: (id: string, first: string, reviewToken?: string) =>
      run(
        id,
        async () => {
          await friendsApi.respond(id, 'accept', reviewToken);
          say(`You and ${first} are friends now`);
        },
        'Could not accept the request',
      ),
    decline: (id: string) =>
      run(
        id,
        () => friendsApi.respond(id, 'reject').then(() => undefined),
        'Could not answer the request',
      ),
    cancel,
  };
};

/** A quiet, finished state at the end of a row: Requested, Invited, Friends. */
export const DoneChip = ({label, icon}: {label: string; icon: IconName}) => {
  const t = useTokens();
  return (
    <View
      style={{
        height: 44,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
      }}>
      <Icon name={icon} color={t.muted} size={16} weight={2.6} />
      <T v="labelSemi" color={t.muted}>
        {label}
      </T>
    </View>
  );
};

/** The one action that fits where you stand with someone. */
export const RelationAction = ({
  relation,
  isPlaceholder,
  loading,
  onAdd,
  onAccept,
}: {
  relation: Relation;
  isPlaceholder: boolean;
  loading?: boolean;
  onAdd: () => void;
  onAccept: () => void;
}) => {
  if (relation === 'friend') {
    return <DoneChip label="Friends" icon="check" />;
  }
  if (relation === 'sent') {
    return isPlaceholder ? (
      <DoneChip label="Invited" icon="mail" />
    ) : (
      <DoneChip label="Requested" icon="clock" />
    );
  }
  if (relation === 'received') {
    return (
      <SmallButton
        label="Accept"
        tone="brand"
        loading={loading}
        onPress={onAccept}
      />
    );
  }
  return (
    <SmallButton
      label={isPlaceholder ? 'Invite' : 'Add'}
      icon={isPlaceholder ? 'mail' : 'plus'}
      loading={loading}
      onPress={onAdd}
    />
  );
};
