import React from 'react';
import {
  RouteProp,
  useNavigation,
  NavigationProp,
} from '@react-navigation/native';
import {UnauthorizeNavigationStackList} from '../../navigators/unauthorizeStack';
import api from '../../services/api';
import {CodeScreen} from '../auth/CodeScreen';
import {apiMessage} from '../auth/kit';

type Props = {
  route: RouteProp<
    UnauthorizeNavigationStackList,
    'ForgotPasswordOTPVerification'
  >;
};

/** The code from the email proves it's you, then you set a new password. */
const ForgotPasswordOTPVerificationScreen = ({route}: Props) => {
  const email = route?.params?.email ?? '';
  const navigation =
    useNavigation<NavigationProp<UnauthorizeNavigationStackList>>();

  return (
    <CodeScreen
      email={email}
      resendAfter={30}
      onBack={() => navigation.goBack()}
      onVerify={async otp => {
        try {
          const {data} = await api.post('/api/auth/verify-otp', {email, otp});
          if (data?.success === false) {
            return data?.message || 'That code didn’t work. Try again.';
          }
          navigation.navigate('ForgotPasswordReset', {email, otp});
        } catch (error) {
          return apiMessage(error, 'That code didn’t work. Try again.');
        }
      }}
      onResend={async () => {
        try {
          const {data} = await api.post('/api/auth/send-otp', {email});
          if (data?.success === false) {
            return data?.message || 'Could not send a new code.';
          }
        } catch (error) {
          return apiMessage(error, 'Could not send a new code.');
        }
      }}
    />
  );
};

export default ForgotPasswordOTPVerificationScreen;
