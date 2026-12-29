import React, {useEffect, useState} from 'react';
import {Alert, View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi from '../../services/friendsApi';
import socket from '../../utils/socket';
import {Button, ButtonRow, T, Tap, rupees, useSnack} from '../../ui';

export function useRelationship(id?: string) {
  const load = useLoad(
    async () => (id ? friendsApi.relationship(id) : null),
    [id],
  );
  const {reload} = load;
  useEffect(() => {
    if (!id) return;
    const refresh = () => reload();
    socket.on('relationships_changed', refresh);
    return () => {
      socket.off('relationships_changed', refresh);
    };
  }, [id, reload]);
  return {...load, data: load.data?.friendId === id ? load.data : null};
}

export function RelationshipActions({
  name,
  relationship,
  onChanged,
  onGroup,
}: {
  name: string;
  relationship: ReturnType<typeof useRelationship>;
  onChanged: () => void;
  onGroup: (id: string) => void;
}) {
  const t = useTokens();
  const say = useSnack();
  const [busy, setBusy] = useState(false);
  const state = relationship.data;
  if (!state)
    return relationship.error ? (
      <Button
        label="Retry relationship details"
        tone="plain"
        onPress={() => relationship.reload()}
      />
    ) : (
      <T v="label" color={t.muted}>
        Checking relationship…
      </T>
    );

  const confirm = (action: 'unfriend' | 'block' | 'unblock') => {
    const label =
      action === 'unfriend'
        ? 'Unfriend'
        : action === 'block'
        ? 'Block'
        : 'Unblock';
    const body =
      action === 'unfriend'
        ? 'Your friendship will end. Previous expenses and payments stay in your history.'
        : action === 'block'
        ? `Direct messages, requests and new direct expenses will be unavailable.${
            state.hasOutstandingBalance || state.groups.length > 0
              ? ' Shared groups, including their group messages, and unsettled balances stay.'
              : ''
          } Previous financial records stay in your history.`
        : 'They can send a friend request again. Friendship requires acceptance.';
    Alert.alert(`${label} ${name}?`, body, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: label,
        style: action === 'unblock' ? 'default' : 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await friendsApi[action](state.friendId);
            say(
              action === 'unfriend'
                ? 'Friend removed'
                : action === 'block'
                ? 'Person blocked'
                : 'Person unblocked',
            );
            onChanged();
          } catch (e) {
            say(errorText(e, 'Could not change the relationship'));
            relationship.reload();
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };
  if (state.blockedByMe)
    return (
      <View style={{gap: 8}}>
        <T v="bodySemi">Blocked</T>
        <Button
          label="Unblock"
          tone="plain"
          loading={busy}
          onPress={() => confirm('unblock')}
        />
      </View>
    );
  return (
    <View style={{gap: 10, paddingTop: 8}}>
      {state.isFriend && state.hasOutstandingBalance && (
        <T v="label" color={t.muted}>
          {state.balance !== 0
            ? `Settle your overall balance of ${rupees(
                state.balance,
              )} before unfriending.`
            : 'Review or decline the outstanding invitation in Friends before unfriending.'}
        </T>
      )}
      {state.isFriend && state.groups.length > 0 && (
        <View style={{gap: 6}}>
          <T v="label" color={t.muted}>
            To unfriend, one of you must leave each common active group first.
          </T>
          {state.groups.map(g => (
            <Tap
              key={g.id}
              onPress={() => onGroup(g.id)}
              accessibilityLabel={`Open ${g.name}`}>
              <T v="bodySemi" color={t.brand}>
                {g.name}
              </T>
            </Tap>
          ))}
        </View>
      )}
      {!state.available && (
        <T v="label" color={t.muted}>
          Direct interactions are unavailable.
        </T>
      )}
      <ButtonRow>
        {state.isFriend && (
          <Button
            label="Unfriend"
            tone="plain"
            disabled={!state.canUnfriend || busy}
            onPress={() => confirm('unfriend')}
          />
        )}
        <Button
          label="Block"
          tone="danger"
          disabled={!state.canBlock || busy}
          onPress={() => confirm('block')}
        />
      </ButtonRow>
    </View>
  );
}
