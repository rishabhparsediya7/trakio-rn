import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from '../../providers/AuthProvider';
import api from '../../services/api';
import {CodeScreen} from '../auth/CodeScreen';
import {apiMessage} from '../auth/kit';

/** Step 2 of signing up: the code from the email creates the account. */
const OtpVerificationScreen = ({navigation, route}) => {
  const email: string = route?.params?.email ?? '';
  const signupToken: string = route?.params?.signupToken ?? '';
  const {signIn} = useAuth();

  return (
    <CodeScreen
      email={email}
      step="Step 2 of 2"
      onBack={() => navigation.goBack()}
      onVerify={async otp => {
        try {
          const {data} = await api.post('/api/auth/verify-otp', {
            email,
            otp,
            signupToken,
          });
          if (!data?.success || !data?.token) {
            return data?.message || 'That code didn’t work. Try again.';
          }
          await AsyncStorage.multiSet([
            ['token', data.token],
            ['refreshToken', data.refreshToken || ''],
            ['userId', data.userId],
          ]);
          await signIn();
        } catch (error) {
          return apiMessage(error, 'That code didn’t work. Try again.');
        }
      }}
      onResend={async () => {
        try {
          const {data} = await api.post('/api/auth/resend-otp', {
            email,
            signupToken,
          });
          if (!data?.success) {
            return data?.message || 'Could not send a new code.';
          }
        } catch (error) {
          return apiMessage(error, 'Could not send a new code.');
        }
      }}
    />
  );
};

export default OtpVerificationScreen;
