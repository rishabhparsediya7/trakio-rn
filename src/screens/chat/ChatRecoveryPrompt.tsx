import React, {useEffect, useState} from 'react';
import {Modal, Pressable, Text, TextInput, View} from 'react-native';
import {KeyState, restoreChatKeys} from '../../features/chat/security/keys';
import {recoverChatPin, setChatPin} from '../../features/chat/security/pin';
import * as Keychain from 'react-native-keychain';

async function verifyTrustedDevice() {
  const service = 'trakio.chat.pin-change-confirmation';
  try {
    await Keychain.setGenericPassword('confirm', 'confirm', {
      service,
      accessControl: Keychain.ACCESS_CONTROL.USER_PRESENCE,
    });
    const entry = await Keychain.getGenericPassword({
      service,
      authenticationPrompt: {
        title: 'Confirm device identity to change your PIN',
      },
    });
    if (!entry) throw new Error('Device verification required');
  } finally {
    await Keychain.resetGenericPassword({service}).catch(() => {});
  }
}

export default function ChatRecoveryPrompt({
  state,
  onDone,
  onRetry,
  onSkip,
}: {
  state: KeyState | null;
  onDone: () => void;
  onRetry?: () => void;
  onSkip?: () => void;
}) {
  const [entry, setEntry] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setEntry('');
    setConfirm('');
    setError('');
    setBusy(false);
  }, [state?.kind]);
  if (!state || state.kind === 'ready') return null;
  const setup = state.kind === 'pin-setup' || state.kind === 'pin-change';
  const finish = async () => {
    if (setup && entry !== confirm) {
      setError('PINs do not match. Try again.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (state.kind === 'error') {
        onRetry?.();
        return;
      }
      if (state.kind === 'recover') await restoreChatKeys(entry);
      else if (state.kind === 'pin-recover') await recoverChatPin(entry);
      else if (setup) {
        if (state.kind === 'pin-change') await verifyTrustedDevice();
        await setChatPin(entry);
      }
      onDone();
    } catch (e: any) {
      setError(
        e?.response?.status === 429
          ? e?.response?.data?.error ?? 'Too many attempts. Try again later.'
          : state.kind === 'pin-recover' && !e?.response
          ? 'Incorrect PIN or unable to unlock chats.'
          : e?.response?.data?.error ??
            e?.message ??
            'Could not complete chat recovery.',
      );
    } finally {
      setBusy(false);
    }
  };
  const input = (value: string, change: (v: string) => void, label: string) => (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={v =>
        change(
          setup || state.kind === 'pin-recover'
            ? v.replace(/\D/g, '').slice(0, 6)
            : v,
        )
      }
      placeholder={label}
      keyboardType={
        setup || state.kind === 'pin-recover' ? 'number-pad' : 'default'
      }
      secureTextEntry={setup || state.kind === 'pin-recover'}
      autoCapitalize="none"
      autoCorrect={false}
      style={{
        borderWidth: 1,
        borderColor: '#999',
        borderRadius: 10,
        padding: 12,
        color: '#151515',
      }}
    />
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => {}}>
      <View
        style={{
          flex: 1,
          backgroundColor: '#0009',
          justifyContent: 'center',
          padding: 24,
        }}>
        <View
          style={{
            backgroundColor: '#fff',
            borderRadius: 22,
            padding: 24,
            gap: 14,
          }}>
          <Text style={{fontSize: 24, fontWeight: '700', color: '#151515'}}>
            {setup
              ? 'Set up secure chat recovery'
              : state.kind === 'pin-recover'
              ? 'Restore your chats'
              : state.kind === 'recover'
              ? 'Restore your previous chats'
              : 'Chat setup unavailable'}
          </Text>
          <Text style={{fontSize: 16, color: '#333', lineHeight: 23}}>
            {setup
              ? 'Create a 6-digit PIN to recover your private chats if you change phones or reinstall Trakio.'
              : state.kind === 'pin-recover'
              ? 'Enter your 6-digit recovery PIN to unlock your private chats.'
              : state.kind === 'recover'
              ? 'Enter your previous recovery key to restore chats before setting a PIN.'
              : 'Check your connection and try again.'}
          </Text>
          {setup || state.kind === 'pin-recover' || state.kind === 'recover'
            ? input(
                entry,
                setEntry,
                state.kind === 'recover'
                  ? 'Previous recovery key'
                  : 'Enter 6-digit PIN',
              )
            : null}
          {setup ? input(confirm, setConfirm, 'Confirm 6-digit PIN') : null}
          {error ? <Text style={{color: '#a00'}}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            disabled={
              busy ||
              (setup
                ? entry.length !== 6 || confirm.length !== 6
                : state.kind === 'pin-recover'
                ? entry.length !== 6
                : state.kind === 'recover' && !entry.trim())
            }
            onPress={finish}
            style={{backgroundColor: '#2438e0', borderRadius: 10, padding: 15}}>
            <Text
              style={{color: '#fff', textAlign: 'center', fontWeight: '700'}}>
              {busy
                ? 'Please wait…'
                : setup
                ? 'Set PIN'
                : state.kind === 'error'
                ? 'Retry'
                : 'Restore chats'}
            </Text>
          </Pressable>
          {onSkip ? (
            <Pressable
              accessibilityRole="button"
              onPress={onSkip}
              style={{padding: 10}}>
              <Text style={{color: '#2438e0', textAlign: 'center'}}>
                Not now
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
