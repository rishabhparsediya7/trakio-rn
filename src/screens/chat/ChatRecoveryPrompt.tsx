import React, {useState} from 'react';
import {Modal, Text, TextInput, View, Pressable} from 'react-native';
import {
  confirmRecoveryKeySaved,
  KeyState,
  restoreChatKeys,
} from '../../features/chat/security/keys';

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
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!state || state.kind === 'ready') return null;

  const finish = async () => {
    setBusy(true);
    try {
      if (state.kind === 'error') {
        onRetry?.();
        return;
      }
      if (state.kind === 'recover') await restoreChatKeys(entry);
      else await confirmRecoveryKeySaved();
      setError('');
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chat recovery failed');
    } finally {
      setBusy(false);
    }
  };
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
            gap: 16,
          }}>
          <Text style={{fontSize: 24, fontWeight: '700', color: '#151515'}}>
            {state.kind === 'save'
              ? 'Save your chat recovery key'
              : state.kind === 'recover'
              ? 'Restore your chats'
              : 'Chat setup unavailable'}
          </Text>
          <Text style={{fontSize: 16, color: '#333', lineHeight: 23}}>
            {state.kind === 'save'
              ? 'Store this key in a password manager. If you lose every signed-in device and this key, old chats cannot be recovered.'
              : state.kind === 'recover'
              ? 'Enter the recovery key you saved to read your old chats on this device.'
              : 'Check your connection and try again. Your chats have not been reset.'}
          </Text>
          {state.kind === 'save' ? (
            <Text
              selectable
              style={{
                fontSize: 17,
                color: '#151515',
                fontFamily: 'monospace',
                backgroundColor: '#f2f2f2',
                padding: 14,
              }}>
              {state.code}
            </Text>
          ) : state.kind === 'recover' ? (
            <TextInput
              value={entry}
              onChangeText={setEntry}
              placeholder="Recovery key"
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
          ) : null}
          {error ? <Text style={{color: '#a00'}}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy || (state.kind === 'recover' && !entry.trim())}
            onPress={finish}
            style={{backgroundColor: '#2438e0', borderRadius: 10, padding: 15}}>
            <Text
              style={{color: '#fff', textAlign: 'center', fontWeight: '700'}}>
              {state.kind === 'save'
                ? "I've saved my key"
                : state.kind === 'error'
                ? 'Retry'
                : busy
                ? 'Restoring…'
                : 'Restore chats'}
            </Text>
          </Pressable>
          {(state.kind === 'recover' || state.kind === 'error') && onSkip ? (
            <Pressable
              accessibilityRole="button"
              onPress={onSkip}
              style={{padding: 10}}>
              <Text style={{color: '#2438e0', textAlign: 'center'}}>
                Not now — use the rest of the app
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
