import React, {useState} from 'react';
import {View} from 'react-native';
import {NavigationProp, useNavigation} from '@react-navigation/native';
import {UnauthorizeNavigationStackList} from '../../navigators/unauthorizeStack';
import api from '../../services/api';
import {Button} from '../../ui';
import {
  AuthField,
  AuthPage,
  FootLink,
  Heading,
  HeadingArt,
  apiMessage,
} from '../auth/kit';

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

/** Ask for a code to set a new password. */
const ForgotPassword = () => {
  const navigation =
    useNavigation<NavigationProp<UnauthorizeNavigationStackList>>();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async () => {
    const address = email.trim();
    if (!isEmail(address)) {
      setError(
        address ? 'That doesn’t look like an email' : 'Enter your email',
      );
      return;
    }
    setLoading(true);
    setError('');
    try {
      const {data} = await api.post('/api/auth/send-otp', {email: address});
      if (data?.success === false) {
        setError(data?.message || 'Could not send the code.');
        return;
      }
      navigation.navigate('ForgotPasswordOTPVerification', {email: address});
    } catch (err) {
      setError(apiMessage(err, 'Could not send the code.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage onBack={() => navigation.goBack()}>
      <View style={{height: 4}} />
      <HeadingArt icon="lock" />
      <Heading
        title="Forgot your password?"
        sub="Enter your email and we’ll send you a code to set a new one."
      />
      <View style={{height: 6}} />
      <AuthField
        label="Email"
        value={email}
        onChangeText={text => {
          setEmail(text);
          setError('');
        }}
        error={error}
        autoFocus
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
      />
      <View style={{flex: 1, minHeight: 8}} />
      <Button label="Send code" onPress={send} loading={loading} />
      <FootLink
        text="Remembered it?"
        link="Sign in"
        onPress={() => navigation.navigate('SignIn')}
      />
    </AuthPage>
  );
};

export default ForgotPassword;
