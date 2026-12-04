import React, {useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {Button, T} from '../../ui';
import {
  AuthPage,
  CodeBoxes,
  FootLink,
  FormError,
  Heading,
  HeadingArt,
  TextButton,
} from './kit';

/**
 * "Check your email": six boxes, a resend countdown and Verify. The code is
 * checked as soon as the sixth digit is in. Used after sign-up and for a
 * forgotten password; each passes what Verify and Resend do.
 */
export const CodeScreen = ({
  email,
  step,
  onBack,
  onVerify,
  onResend,
  resendAfter = 60,
}: {
  email: string;
  step?: string;
  onBack: () => void;
  /** Resolves to an error message, or nothing when the code was right. */
  onVerify: (code: string) => Promise<string | void>;
  onResend: () => Promise<string | void>;
  resendAfter?: number;
}) => {
  const t = useTokens();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [wait, setWait] = useState(resendAfter);
  const tried = useRef('');

  useEffect(() => {
    if (wait <= 0) {
      return;
    }
    const timer = setTimeout(() => setWait(w => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (value = code) => {
    if (value.length < 6 || busy) {
      return;
    }
    tried.current = value;
    setBusy(true);
    setError('');
    try {
      const problem = await onVerify(value);
      if (problem) {
        setError(problem);
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setError('');
    try {
      const problem = await onResend();
      if (problem) {
        setError(problem);
      } else {
        setCode('');
        setWait(resendAfter);
      }
    } finally {
      setResending(false);
    }
  };

  const clock = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(
    2,
    '0',
  )}`;

  return (
    <AuthPage
      onBack={onBack}
      right={
        step ? (
          <T v="label" color={t.muted}>
            {step}
          </T>
        ) : null
      }>
      <View style={{height: 4}} />
      <HeadingArt icon="mail" />
      <Heading
        title="Check your email"
        sub={
          <>
            We sent a 6-digit code to <T v="bodyBold">{email}</T>
          </>
        }
      />
      <View style={{height: 6}} />
      <CodeBoxes
        value={code}
        error={!!error}
        onChange={value => {
          setCode(value);
          setError('');
          // Check it straight away once all six are in, once per code.
          if (value.length === 6 && value !== tried.current) {
            verify(value);
          }
        }}
      />
      <FormError text={error} />
      {wait > 0 ? (
        <T v="body" color={t.muted} style={{paddingVertical: 8}}>
          Didn’t get it? Resend in <T v="bodyBold">{clock}</T>
        </T>
      ) : (
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <T v="body" color={t.muted}>
            Didn’t get it?
          </T>
          <TextButton
            label={resending ? 'Sending…' : 'Send a new code'}
            onPress={resend}
            disabled={resending}
          />
        </View>
      )}
      <View style={{flex: 1, minHeight: 8}} />
      <Button
        label="Verify"
        onPress={() => verify()}
        loading={busy}
        disabled={code.length < 6}
      />
      <FootLink text="Wrong email?" link="Change it" onPress={onBack} />
    </AuthPage>
  );
};
