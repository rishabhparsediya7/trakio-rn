import NotificationPolicy from './NotificationPolicy';
import NotificationCategories from './NotificationCategories';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {useEffect, useState} from 'react';
import {Linking, TextInput, View} from 'react-native';
import {LEGAL_URLS} from '../../constants/legal';
import {initializeChatKeys, KeyState} from '../../features/chat/security/keys';
import {removeChatKey} from '../../features/chat/security/keyStore';
import {errorText, useLoad} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {ThemePreference, useTheme} from '../../providers/ThemeContext';
import moneyApi from '../../services/moneyApi';
import api from '../../services/api';
import {
  registerForNotifications,
  unregisterNotifications,
} from '../../services/notificationService';
import peopleApi from '../../services/peopleApi';
import {uploadProfilePicture} from '../../services/userService';
import {MediaPickerSheet} from '../../ui/MediaPickerSheet';
import ChatRecoveryPrompt from '../chat/ChatRecoveryPrompt';
import {type} from '../../theme/type';
import {
  Avatar,
  Button,
  ButtonRow,
  Card,
  Header,
  Icon,
  Screen,
  Segmented,
  SettingRow,
  Sheet,
  SlideToConfirm,
  T,
  Tap,
  rupees,
  useSnack,
} from '../../ui';

/** You: name, photo, look of the app, money shortcuts, and signing out. */
const Profile = () => {
  const {t, preference, setPreference} = useTheme();
  const nav = useAuthorizeNavigation();
  const say = useSnack();
  const {user, setUser, signOut} = useAuth() as any;
  const [editing, setEditing] = useState(false);
  const [photoPicker, setPhotoPicker] = useState(false);
  const [name, setName] = useState(user.name ?? '');
  const [notify, setNotify] = useState(true);
  const [channels, setChannels] = useState<{
    in_app: boolean;
    push: boolean;
    email: boolean;
  } | null>(null);
  const [savingChannel, setSavingChannel] = useState(false);
  const [askOut, setAskOut] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [recoveryState, setRecoveryState] = useState<KeyState | null>(null);

  const me = useLoad(() => peopleApi.me());
  const money = useLoad(() => moneyApi.summary());

  useEffect(() => {
    api
      .get('/api/notifications/preferences')
      .then(response => setChannels(response.data.data))
      .catch(() =>
        say(
          'Could not load notification preferences. Reopen Profile to retry.',
        ),
      );
    AsyncStorage.getItem('notificationsOff').then(off =>
      setNotify(off !== 'true'),
    );
  }, [say]);

  const shownName = me.data?.name || user.name || '';
  const email = me.data?.email || user.email;
  const photo = me.data?.profilePicture || user.photoUrl || null;
  const usesPassword =
    (me.data?.userLoginProvider ?? user.userLoginProvider) !== 'google';

  const saveName = async () => {
    setEditing(false);
    const next = name.trim();
    if (!next || next === shownName) {
      return;
    }
    try {
      await peopleApi.updateProfile({name: next});
      setUser({...user, name: next});
      me.reload();
    } catch (e) {
      say(errorText(e, 'Could not change your name'));
    }
  };

  const changePhoto = async (
    asset: import('react-native-image-picker').Asset,
  ) => {
    try {
      const {url} = await uploadProfilePicture(asset);
      setUser({...user, photoUrl: url});
      me.reload();
    } catch {
      say('Could not upload the photo');
    }
  };

  const removePhoto = async () => {
    try {
      await peopleApi.removeProfilePhoto();
      setUser({...user, photoUrl: null});
      me.reload();
    } catch (e) {
      say(errorText(e, 'Could not remove the photo'));
    }
  };

  const toggleNotify = async () => {
    const next = !notify;
    setNotify(next);
    if (next) {
      await AsyncStorage.removeItem('notificationsOff');
      registerForNotifications(user.userId);
    } else {
      await AsyncStorage.setItem('notificationsOff', 'true');
      unregisterNotifications(user.userId);
    }
  };

  const toggleChannel = async (channel: 'in_app' | 'push' | 'email') => {
    if (!channels || savingChannel) return;
    setSavingChannel(true);
    try {
      const response = await api.patch('/api/notifications/preferences', {
        [channel]: !channels[channel],
      });
      setChannels(response.data.data);
      if (channel === 'push' && response.data.data.push) {
        await AsyncStorage.removeItem('notificationsOff');
        setNotify(true);
        await registerForNotifications(user.userId);
      }
    } catch (e) {
      say(errorText(e, 'Could not save notification preferences'));
    } finally {
      setSavingChannel(false);
    }
  };

  const deleteAccount = async () => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    try {
      // Stop pushes to this phone while the session still works.
      await unregisterNotifications(user.userId);
      await peopleApi.deleteAccount();
      await removeChatKey(user.userId);
      setAskDelete(false);
      await signOut();
    } catch (e) {
      setDeleting(false);
      say(errorText(e, 'Could not delete your account'));
    }
  };

  const m = money.data;
  const moneyHint = m
    ? m.left !== null
      ? `${rupees(m.left)} left this month`
      : `${rupees(m.spent)} spent this month`
    : ' ';

  return (
    <Screen>
      <Header
        onBack={() => nav.goBack()}
        right={
          <Tap
            onPress={
              editing
                ? saveName
                : () => {
                    setName(shownName);
                    setEditing(true);
                  }
            }
            style={{
              height: 48,
              paddingHorizontal: 20,
              borderRadius: 24,
              backgroundColor: t.brandC,
              justifyContent: 'center',
            }}>
            <T v="bodySemi" color={t.onBrandC}>
              {editing ? 'Done' : 'Edit'}
            </T>
          </Tap>
        }
      />

      <View
        style={{alignItems: 'center', gap: 4, paddingTop: 4, paddingBottom: 8}}>
        <Avatar
          id={user.userId || 'me'}
          name={shownName || 'You'}
          photo={photo}
          size={112}
          fill={t.brandC}
          ink={t.onBrandC}
          textSize={40}
        />
        {editing ? (
          <TextInput
            accessibilityLabel="Your name"
            value={name}
            onChangeText={setName}
            autoFocus
            onSubmitEditing={saveName}
            returnKeyType="done"
            style={[
              type.title,
              {
                marginTop: 8,
                width: 280,
                height: 56,
                paddingHorizontal: 20,
                borderRadius: 24,
                backgroundColor: t.surface,
                color: t.text,
                textAlign: 'center',
              },
            ]}
          />
        ) : (
          <T v="h2" style={{paddingTop: 8}}>
            {shownName}
          </T>
        )}
        <T v="label" color={t.muted}>
          {email}
        </T>
        {editing ? (
          <Tap
            onPress={() => setPhotoPicker(true)}
            style={{
              marginTop: 8,
              height: 44,
              paddingHorizontal: 18,
              borderRadius: 20,
              backgroundColor: t.surface2,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}>
            <Icon name="camera" size={18} color={t.text} />
            <T v="labelSemi">Change photo</T>
          </Tap>
        ) : null}
      </View>

      <Card padded style={{paddingTop: 18, gap: 10}}>
        <T v="bodySemi">Appearance</T>
        <Segmented<ThemePreference>
          value={preference}
          onChange={setPreference}
          height={52}
          options={[
            {key: 'system', label: 'System'},
            {key: 'light', label: 'Light'},
            {key: 'dark', label: 'Dark'},
          ]}
        />
      </Card>

      <Card>
        <SettingRow
          title="My money"
          hint={moneyHint}
          onPress={() => nav.navigate('Money')}
        />
        <SettingRow
          first={false}
          title="Reports"
          hint="Export as PDF"
          onPress={() => nav.navigate('Money', {tab: 'report'})}
        />
      </Card>

      <Card>
        <SettingRow
          title="Privacy Policy"
          onPress={() => Linking.openURL(LEGAL_URLS.privacy)}
        />
        <SettingRow
          first={false}
          title="Terms & Conditions"
          onPress={() => Linking.openURL(LEGAL_URLS.terms)}
        />
      </Card>

      <Card>
        <SettingRow
          title="Blocked users"
          onPress={() => nav.navigate('BlockedUsers')}
        />
        <SettingRow
          first={false}
          title="Chat recovery PIN"
          hint="Set or change your PIN"
          onPress={async () => {
            try {
              const state = await initializeChatKeys();
              setRecoveryState(
                state.kind === 'ready' ? {kind: 'pin-change'} : state,
              );
            } catch (e) {
              say(errorText(e, 'Could not check chat recovery'));
            }
          }}
        />
        <SettingRow
          first={false}
          title="Notifications on this device"
          hint="Requires notification permission"
          toggle={notify}
          onPress={toggleNotify}
        />
        {channels
          ? (['in_app', 'push', 'email'] as const).map(channel => (
              <SettingRow
                key={channel}
                first={false}
                title={
                  {
                    in_app: 'In-app notifications',
                    push: 'Push notifications',
                    email: 'Email notifications',
                  }[channel]
                }
                hint={
                  savingChannel
                    ? 'Saving…'
                    : channel === 'email'
                    ? 'Account-wide alerts to your verified email. Security codes always arrive.'
                    : channel === 'in_app'
                    ? 'New inbox alerts. Activity history stays available.'
                    : 'Account-wide preference for all your devices'
                }
                toggle={channels[channel]}
                onPress={() => toggleChannel(channel)}
              />
            ))
          : null}
        <NotificationPolicy />
        {channels && <NotificationCategories global={channels} />}
        {usesPassword ? (
          <SettingRow
            first={false}
            title="Security"
            hint="Change password"
            onPress={() => nav.navigate('UpdatePassword')}
          />
        ) : null}
      </Card>

      {askOut ? (
        <ButtonRow>
          <Button
            label="Stay"
            tone="plain"
            height={56}
            onPress={() => setAskOut(false)}
          />
          <Button
            label="Log out"
            tone="money"
            height={56}
            onPress={() => signOut()}
          />
        </ButtonRow>
      ) : (
        <Button
          label="Log out"
          tone="plain"
          height={56}
          onPress={() => setAskOut(true)}
        />
      )}

      <Tap
        onPress={() => setAskDelete(true)}
        accessibilityLabel="Delete account"
        style={{alignSelf: 'center', padding: 12}}>
        <T v="label" color={t.owe}>
          Delete account
        </T>
      </Tap>

      <MediaPickerSheet
        visible={photoPicker}
        onClose={() => setPhotoPicker(false)}
        title="Profile photo"
        onPhoto={asset => {
          void changePhoto(asset);
        }}
        onRemove={() => {
          void removePhoto();
        }}
      />
      <Sheet
        visible={askDelete}
        onClose={() => !deleting && setAskDelete(false)}
        label="Delete account">
        <T v="title">Delete your account?</T>
        <T v="body" color={t.muted}>
          Your name, email, phone, photo, personal expenses, budgets and friends
          are deleted for good. This can't be undone.
        </T>
        <T v="body" color={t.muted}>
          Splits and payments you share with others stay, shown as "Deleted
          user", so their balances still add up. Settle up first if you can.
        </T>
        <SlideToConfirm
          label={deleting ? 'Deleting…' : 'Slide to delete'}
          accessibilityLabel="Delete my account for good"
          onConfirm={deleteAccount}
        />
      </Sheet>
      <ChatRecoveryPrompt
        state={recoveryState}
        onDone={() => {
          initializeChatKeys()
            .then(state =>
              setRecoveryState(state.kind === 'ready' ? null : state),
            )
            .catch(() => setRecoveryState({kind: 'error'}));
        }}
        onRetry={() => setRecoveryState(null)}
        onSkip={() => setRecoveryState(null)}
      />
    </Screen>
  );
};

export default Profile;
