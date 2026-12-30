import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, TextInput, View} from 'react-native';
import * as Keychain from 'react-native-keychain';
import {KeyState, restoreChatKeys} from '../../features/chat/security/keys';
import {recoverChatPin, setChatPin} from '../../features/chat/security/pin';
import {useTokens} from '../../providers/ThemeContext';
import {Icon, Sheet, T} from '../../ui';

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

/** One secure input drives the six visible positions. */
function PinEntry({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled: boolean;
}) {
  const t = useTokens();
  return (
    <View style={styles.pinRow}>
      {Array.from({length: 6}, (_, index) => (
        <React.Fragment key={index}>
          {index === 3 ? (
            <T
              accessibilityElementsHidden
              importantForAccessibility="no"
              color={t.muted}
              style={styles.dash}>
              –
            </T>
          ) : null}
          <View
            accessible={false}
            style={[
              styles.digit,
              {
                borderBottomColor: index === Math.min(value.length, 5) ? t.brand : t.line,
              },
            ]}>
            <T v="h2" color={value.length > index ? t.text : t.muted}>
              {value.length > index ? '•' : '·'}
            </T>
          </View>
        </React.Fragment>
      ))}
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={v => onChange(v.replace(/\D/g, '').slice(0, 6))}
        editable={!disabled}
        keyboardType="number-pad"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        maxLength={6}
        caretHidden
        underlineColorAndroid="transparent"
        style={styles.pinInput}
      />
    </View>
  );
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
  const t = useTokens();
  const [entry, setEntry] = useState('');
  const [confirm, setConfirm] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setEntry('');
    setConfirm('');
    setStep(1);
    setError('');
    setBusy(false);
  }, [state?.kind]);

  if (!state || state.kind === 'ready') return null;
  const setup = state.kind === 'pin-setup' || state.kind === 'pin-change';
  const pin = setup || state.kind === 'pin-recover';
  const title = setup
    ? step === 2
      ? 'Confirm your PIN'
      : state.kind === 'pin-change'
      ? 'Change your PIN'
      : 'Create a PIN'
    : state.kind === 'pin-recover'
    ? 'Restore your chats'
    : state.kind === 'recover'
    ? 'Restore your previous chats'
    : 'Chat setup unavailable';
  const description = setup
    ? step === 1
      ? 'Choose a 6-digit PIN. Next, you’ll confirm it to finish setup.'
      : 'Enter the same 6-digit PIN again.'
    : state.kind === 'pin-recover'
    ? 'Enter your 6-digit recovery PIN to unlock your private chats.'
    : state.kind === 'recover'
    ? 'Enter your previous recovery key to restore chats before setting a PIN.'
    : 'Check your connection and try again.';

  const close = () => {
    if (busy) return;
    if (setup && step === 2) {
      setStep(1);
      setConfirm('');
      setError('');
    } else {
      onSkip?.();
    }
  };

  const proceed = async () => {
    if (busy) return;
    if (setup && step === 1) {
      if (entry.length !== 6) return;
      setError('');
      setStep(2);
      return;
    }
    if (setup && entry !== confirm) {
      setError('PINs do not match. Try again.');
      setConfirm('');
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

  const valid = setup
    ? (step === 1 ? entry : confirm).length === 6
    : state.kind === 'pin-recover'
    ? entry.length === 6
    : state.kind !== 'recover' || !!entry.trim();
  const secondary = setup && step === 2 ? 'Back' : onSkip ? 'Not now' : null;

  const actions = (
    <View style={styles.actions}>
      {secondary ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={close}
          style={[styles.secondary, {backgroundColor: t.brandC}]}>
          <T v="bodyBold" color={t.onBrandC}>{secondary}</T>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{disabled: busy || !valid}}
        disabled={busy || !valid}
        onPress={proceed}
        style={[styles.primary, {backgroundColor: t.brand, opacity: busy || !valid ? 0.55 : 1}]}>
        <T v="bodyBold" color={t.onBrand}>
          {busy ? 'Please wait…' : setup ? (step === 1 ? 'Continue' : 'Set PIN') : state.kind === 'error' ? 'Retry' : 'Restore chats'}
        </T>
      </Pressable>
    </View>
  );

  return (
    <Sheet visible onClose={close} label={title} footer={actions}>
      <View style={styles.heading}>
        <View style={[styles.mark, {backgroundColor: t.brandC}]}>
          <Icon name="lock" color={t.onBrandC} size={25} />
        </View>
        <View style={styles.headingText}>
          {setup ? <T v="label" color={t.brand}>STEP {step} OF 2</T> : null}
          <T v="h2">{title}</T>
        </View>
      </View>
      {setup ? (
        <View style={styles.progress}>
          {[1, 2].map(n => (
            <View
              key={n}
              style={[styles.progressBar, {backgroundColor: n <= step ? t.brand : t.line}]}
            />
          ))}
        </View>
      ) : null}
      <T color={t.muted}>{description}</T>
      {pin ? (
        <PinEntry
          value={setup && step === 2 ? confirm : entry}
          onChange={v => {
            setError('');
            if (setup && step === 2) setConfirm(v);
            else setEntry(v);
          }}
          label={setup && step === 2 ? 'Confirm 6-digit PIN' : 'Enter 6-digit PIN'}
          disabled={busy}
        />
      ) : state.kind === 'recover' ? (
        <TextInput
          accessibilityLabel="Previous recovery key"
          placeholder="Previous recovery key"
          placeholderTextColor={t.muted}
          value={entry}
          onChangeText={setEntry}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          style={[styles.legacyInput, {borderBottomColor: t.line, color: t.text}]}
        />
      ) : null}
      {error ? <T color={t.owe} accessibilityRole="alert">{error}</T> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  heading: {flexDirection: 'row', alignItems: 'center', gap: 12},
  headingText: {flex: 1, gap: 2},
  mark: {width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  progress: {flexDirection: 'row', gap: 5},
  progressBar: {height: 4, borderRadius: 3, flex: 1},
  pinRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  digit: {flex: 1, minWidth: 0, height: 40, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2},
  dash: {marginHorizontal: 8},
  pinInput: {...StyleSheet.absoluteFillObject, color: 'transparent', fontSize: 16, padding: 0},
  legacyInput: {borderBottomWidth: 1, paddingVertical: 10, fontSize: 16},
  actions: {flexDirection: 'row', alignItems: 'center', gap: 10},
  secondary: {flex: 1, minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  primary: {flex: 1.3, minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
});
