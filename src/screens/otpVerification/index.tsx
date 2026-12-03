import React, {useState, useEffect, useRef} from 'react';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import {type} from '../../theme/type';
import {Button as UiButton, T} from '../../ui';
import {
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import api from '../../services/api';

const OtpVerificationScreen = ({navigation, route}) => {
  const email = route?.params?.email;
  const signupToken = route?.params?.signupToken;
  const {signIn} = useAuth();
  const t = useTokens();
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const inputs = useRef<TextInput[]>([]);
  const BASE_URL = process.env.BASE_URL;
  const [resendLoading, setResendLoading] = useState(false);
  const [isResendEnabled, setIsResendEnabled] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timer <= 0) {
      setIsResendEnabled(true);
    }
  }, [timer]);

  const handleOtpChange = (value, index) => {
    if (value && !/^\d*$/.test(value)) {return;} // only allow digits or empty string

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus to next input on number input
    if (value && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = ({nativeEvent}, index) => {
    // Handle backspace
    if (nativeEvent.key === 'Backspace') {
      if (otp[index]) {
        // If current field has a value, clear it but stay in the same field
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
        inputs.current[index - 1]?.focus();
      } else if (index > 0) {
        // If current field is empty, move to previous field
        inputs.current[index - 1]?.focus();
      }
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    try {
      const result = await api.post('/api/auth/verify-otp', {
        email,
        otp: otp.join(''),
        signupToken,
      });
      const {success, token, refreshToken, userId} = result.data;
      if (success && token) {
        await AsyncStorage.multiSet([
          ['token', token],
          ['refreshToken', refreshToken || ''],
          ['userId', userId],
        ]);
        await signIn();
      }
    } catch (error: any) {
      console.log('🚀 ~ handleVerify ~ error:', error);
      Toast.show({
        type: 'error',
        text1: error.response?.data?.message || 'Could not verify the code',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    try {
      const result = await api.post('/api/auth/resend-otp', {
        email,
        signupToken,
      });
      const {success} = result.data;
      if (success) {
        setTimer(60);
        setIsResendEnabled(false);
      }
    } catch (error: any) {
      console.log('🚀 ~ handleResend ~ error:', error);
      Toast.show({
        type: 'error',
        text1: error.response?.data?.message || 'Could not resend the code',
      });
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{flex: 1, backgroundColor: t.bg}}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
          gap: 8,
        }}
        keyboardShouldPersistTaps="handled">
        <T v="h1" style={{textAlign: 'center'}}>
          Check your email
        </T>
        <T
          v="body"
          color={t.muted}
          style={{textAlign: 'center', marginBottom: 24}}>
          We sent a 6-digit code to {email}
        </T>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref: TextInput | null) => {
                if (ref) {
                  inputs.current[index] = ref;
                }
              }}
              accessibilityLabel={`Digit ${index + 1}`}
              style={[
                type.h2,
                {
                  width: 48,
                  height: 60,
                  borderRadius: 18,
                  backgroundColor: t.surface,
                  borderWidth: 2,
                  borderColor: digit ? t.brand : 'transparent',
                  textAlign: 'center',
                  color: t.text,
                  padding: 0,
                },
              ]}
              keyboardType="number-pad"
              maxLength={1}
              value={digit}
              onChangeText={value => handleOtpChange(value, index)}
              onKeyPress={e => handleKeyPress(e, index)}
              returnKeyType={index === 5 ? 'done' : 'next'}
            />
          ))}
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 12,
          }}>
          <T v="body" color={t.muted}>
            Didn't get it?
          </T>
          <TouchableOpacity
            disabled={!isResendEnabled}
            onPress={handleResend}
            style={{padding: 8}}>
            {resendLoading ? (
              <ActivityIndicator color={t.brand} />
            ) : (
              <T v="bodySemi" color={isResendEnabled ? t.brand : t.muted}>
                {isResendEnabled ? 'Send again' : `Send again in ${timer}s`}
              </T>
            )}
          </TouchableOpacity>
        </View>

        <View style={{marginTop: 24}}>
          <UiButton
            label="Verify"
            onPress={handleVerify}
            loading={loading}
            disabled={otp.join('').length < 6}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default OtpVerificationScreen;
