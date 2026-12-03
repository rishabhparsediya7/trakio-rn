import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useMemo, useState} from 'react';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import groupApi from '../../services/groupApi';
import {Button, Header, Loading, Screen, useSnack} from '../../ui';
import {PeoplePicker, PickPerson} from '../split/PeoplePicker';

/** Tick who should be in the group. New ticks are added, cleared ones removed. */
const AddMembers = () => {
  const nav = useAuthorizeNavigation();
  const say = useSnack();
  const {user} = useAuth();
  const {groupId} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'AddMembers'>>().params;
  const details = useLoad(() => groupApi.details(groupId), [groupId]);
  const [picked, setPicked] = useState<PickPerson[] | null>(null);
  const [busy, setBusy] = useState(false);

  const current = useMemo(
    () =>
      (details.data?.members ?? []).filter(
        m => m.isMember && m.id !== user.userId,
      ),
    [details.data, user.userId],
  );

  useEffect(() => {
    if (details.data && picked === null) {
      setPicked(
        current.map(m => ({id: m.id, name: m.name, photo: m.profilePicture})),
      );
    }
  }, [details.data, current, picked]);

  const g = details.data;
  if (!g || !picked) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} />
        <Loading />
      </Screen>
    );
  }

  const added = picked
    .filter(p => !current.some(m => m.id === p.id))
    .map(p => p.id);
  const removed = current
    .filter(m => !picked.some(p => p.id === m.id))
    .map(m => m.id);
  const changes = added.length + removed.length;

  const save = async () => {
    setBusy(true);
    try {
      if (added.length) {await groupApi.addMembers(groupId, added);}
      if (removed.length) {await groupApi.removeMembers(groupId, removed);}
      nav.goBack();
    } catch (e) {
      say(errorText(e, 'Could not update the group'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label={
            changes
              ? `Save ${changes} change${changes === 1 ? '' : 's'}`
              : 'Done'
          }
          onPress={changes ? save : () => nav.goBack()}
          loading={busy}
          lift
        />
      }>
      <Header
        onBack={() => nav.goBack()}
        backIcon="close"
        title={`People in ${g.name}`}
      />
      <PeoplePicker selected={picked} onChange={setPicked} />
    </Screen>
  );
};

export default AddMembers;
