import React, {useState} from 'react';
import {Alert, View} from 'react-native';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import {errorText, useLoad} from '../../hooks/useLoad';
import friendsApi, {BlockedPerson} from '../../services/friendsApi';
import {
  Avatar,
  Card,
  Empty,
  Header,
  Loading,
  Screen,
  SmallButton,
  T,
  Tap,
  useSnack,
  Button,
} from '../../ui';

const BlockedUsers = () => {
  const nav = useAuthorizeNavigation();
  const t = useTokens();
  const say = useSnack();
  const list = useLoad(() => friendsApi.blocked());
  const [busy, setBusy] = useState<string | null>(null);
  const confirm = (person: BlockedPerson) =>
    Alert.alert(
      `Unblock ${person.name}?`,
      'They can send a friend request again. Friendship requires acceptance.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Unblock',
          onPress: async () => {
            setBusy(person.id);
            try {
              await friendsApi.unblock(person.id);
              list.setData(
                previous => previous?.filter(p => p.id !== person.id) ?? [],
              );
              say('Person unblocked');
              list.reload();
            } catch (e) {
              say(errorText(e, 'Could not unblock this person'));
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  return (
    <Screen refreshing={list.refreshing} onRefresh={() => list.reload(true)}>
      <Header title="Blocked users" onBack={() => nav.goBack()} />
      {list.error ? (
        <Button label="Retry" onPress={() => list.reload()} />
      ) : !list.data ? (
        <Loading />
      ) : list.data.length === 0 ? (
        <Empty title="No blocked users" />
      ) : (
        <Card>
          {list.data.map((person, i) => (
            <View
              key={person.id}
              style={{
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: t.line,
              }}>
              <Avatar
                id={person.id}
                name={person.name}
                photo={person.profilePicture}
                size={48}
                fill={t.surface2}
                ink={t.text}
              />
              <Tap
                style={{flex: 1}}
                accessibilityLabel={`View ${person.name} history`}
                onPress={() =>
                  nav.navigate('FriendChat', {
                    id: person.id,
                    name: person.name,
                    photo: person.profilePicture,
                  })
                }>
                <T v="bodySemi" numberOfLines={1}>
                  {person.name}
                </T>
              </Tap>
              <SmallButton
                label="Unblock"
                tone="outline"
                loading={busy === person.id}
                onPress={() => confirm(person)}
              />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
};
export default BlockedUsers;
