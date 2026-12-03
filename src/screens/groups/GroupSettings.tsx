import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useState} from 'react';
import {Alert, View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import groupApi from '../../services/groupApi';
import {
  Avatar,
  Button,
  Card,
  Field,
  Header,
  Loading,
  Screen,
  SettingRow,
  T,
  rupees,
  useSnack,
} from '../../ui';
import {exportGroupCsv} from '../../utils/fileUtil';
import {look} from '../shared/look';

/** Who's in the group, how debts are worked out, export, and leaving. */
const GroupSettings = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {user} = useAuth();
  const {groupId} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'GroupSettings'>>().params;
  const details = useLoad(() => groupApi.details(groupId), [groupId]);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const g = details.data;
  if (!g) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} />
        <Loading />
      </Screen>
    );
  }

  const isCreator = g.createdByUser === user.userId;
  const settled = g.debts.length === 0;

  const rename = async () => {
    const next = name?.trim();
    setName(null);
    if (!next || next === g.name) {return;}
    try {
      await groupApi.update({groupId, name: next});
      details.reload();
    } catch (e) {
      say(errorText(e, 'Could not rename the group'));
    }
  };

  const toggleSimplify = async () => {
    details.setData({...g, simplifyDebts: !g.simplifyDebts});
    try {
      await groupApi.update({groupId, simplifyDebts: !g.simplifyDebts});
    } finally {
      details.reload();
    }
  };

  const exportCsv = async () => {
    try {
      await exportGroupCsv(groupId, g.name);
    } catch {
      say('Could not export. Try again.');
    }
  };

  const leave = () => {
    if (!g.canLeave) {return say('Settle all balances first');}
    Alert.alert(`Leave ${g.name}?`, 'You won’t see this group anymore.', [
      {text: 'Stay', style: 'cancel'},
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await groupApi.removeMembers(groupId, [user.userId]);
            nav.popToTop();
            say(`You left ${g.name}`);
          } catch (e) {
            say(errorText(e, 'Could not leave the group'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const remove = () => {
    if (!settled) {return say('Settle all balances before deleting');}
    Alert.alert(
      `Delete ${g.name}?`,
      'Its expenses and payments are deleted for everyone. This can’t be undone.',
      [
        {text: 'Keep', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await groupApi.remove(groupId);
              nav.popToTop();
              say(`${g.name} deleted`);
            } catch (e) {
              say(errorText(e, 'Could not delete the group'));
            }
          },
        },
      ],
    );
  };

  return (
    <Screen
      refreshing={details.refreshing}
      onRefresh={() => details.reload(true)}>
      <Header onBack={() => nav.goBack()} title={`${g.name} settings`} />

      {name === null ? (
        <Card>
          <SettingRow
            title={g.name}
            hint="Group name"
            onPress={() => setName(g.name)}
          />
        </Card>
      ) : (
        <Field
          value={name}
          onChangeText={setName}
          autoFocus
          onSubmitEditing={rename}
          onBlur={rename}
          returnKeyType="done"
        />
      )}

      <Card style={{paddingHorizontal: 18, paddingTop: 6}}>
        {g.members.map(m => {
          const L = look(t, m.net);
          return (
            <View
              key={m.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                height: 68,
              }}>
              <Avatar
                id={m.id}
                name={m.name}
                photo={m.profilePicture}
                size={48}
                fill={L.fill}
                ink={L.ink}
              />
              <View style={{flex: 1}}>
                <T v="bodySemi" numberOfLines={1}>
                  {m.name}
                  {m.id === user.userId ? ' (you)' : ''}
                </T>
                <T v="label" color={t.muted}>
                  {!m.isMember
                    ? 'Left the group'
                    : m.net > 0
                    ? `gets back ${rupees(m.net)}`
                    : m.net < 0
                    ? `owes ${rupees(m.net)}`
                    : m.isPlaceholder
                    ? 'Invited, all settled'
                    : 'All settled'}
                </T>
              </View>
            </View>
          );
        })}
        <Button
          label="Add or remove people"
          tone="tonal"
          height={56}
          style={{marginTop: 6, marginBottom: 12}}
          onPress={() => nav.navigate('AddMembers', {groupId})}
        />
      </Card>

      <Card>
        <SettingRow
          title="Simplify debts"
          hint={
            g.paymentsNeeded.direct > g.paymentsNeeded.simplified
              ? `${g.paymentsNeeded.direct} payments become ${g.paymentsNeeded.simplified}`
              : 'Fewest payments to get even'
          }
          toggle={g.simplifyDebts}
          onPress={toggleSimplify}
        />
      </Card>

      <Card>
        <SettingRow
          title="Export expenses"
          hint="A spreadsheet of every expense and payment"
          onPress={exportCsv}
        />
        <SettingRow
          first={false}
          title="Leave group"
          tone={t.owe}
          hint={
            g.canLeave
              ? 'You won’t see this group anymore'
              : 'Settle all balances first'
          }
          onPress={busy ? undefined : leave}
        />
        {isCreator ? (
          <SettingRow
            first={false}
            title="Delete group"
            tone={t.owe}
            hint={
              settled
                ? 'For everyone, with all its expenses'
                : 'Settle all balances first'
            }
            onPress={remove}
          />
        ) : null}
      </Card>
    </Screen>
  );
};

export default GroupSettings;
