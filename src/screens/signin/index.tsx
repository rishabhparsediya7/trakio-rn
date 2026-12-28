import React, {useRef, useState} from 'react';
import {Linking, TextInput, View} from 'react-native';
import {LEGAL_URLS} from '../../constants/legal';
import {useAuth} from '../../providers/AuthProvider';
import {Button, Wordmark} from '../../ui';
import {
  AuthField,
  AuthPage,
  FootLink,
  FormError,
  GoogleButton,
  Heading,
  OrLine,
  TextButton,
} from '../auth/kit';
import {googleSignIn} from './googleSigninUtil';

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

const SignInScreen = ({navigation}) => {
  const {signInWithPassword, signInWithGoogle} = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{email?: string; password?: string}>({});
  const [googleError, setGoogleError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const handleSignIn = async () => {
    const address = email.trim();
    const next = {
      email: !address
        ? 'Enter your email'
        : !isEmail(address)
        ? 'That doesn’t look like an email'
        : undefined,
      password: password ? undefined : 'Enter your password',
    };
    setErrors(next);
    if (next.email || next.password) {
      return;
    }
    setLoading(true);
    try {
      const response = await signInWithPassword({email: address, password});
      if (response?.code === 'EMAIL_NOT_VERIFIED') {
        navigation.navigate('OTPVerification', {
          email: response.email,
          signupToken: response.signupToken,
        });
        return;
      }
      if (!response?.success) {
        setErrors({
          password: response?.message || 'Could not sign you in. Try again.',
        });
      }
    } catch (error) {
      setErrors({password: 'Could not sign you in. Try again.'});
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleError('');
    setGoogleLoading(true);
    try {
      const {success, userInfo} = await googleSignIn();
      if (!success) {
        setGoogleError('Google sign-in was cancelled or failed.');
        return;
      }
      const response = await signInWithGoogle({
        idToken: userInfo?.data?.idToken || '',
      });
      if (!response?.success || !response?.token) {
        setGoogleError(response?.message || 'Could not sign in with Google.');
      }
    } catch (error) {
      setGoogleError(
        error instanceof Error
          ? error.message
          : 'Could not sign in with Google.',
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthPage>
      <View style={{height: 48, justifyContent: 'center'}}>
        <Wordmark />
      </View>
      <View style={{height: 4}} />
      <Heading title="Welcome back" sub="Sign in to see who owes whom." />
      <View style={{height: 4}} />
      <GoogleButton onPress={handleGoogle} loading={googleLoading} />
      <FormError text={googleError} />
      <OrLine label="or with email" />
      <AuthField
        label="Email"
        value={email}
        onChangeText={text => {
          setEmail(text);
          setErrors(e => ({...e, email: undefined}));
        }}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <AuthField
        label="Password"
        secret
        inputRef={passwordRef}
        value={password}
        onChangeText={text => {
          setPassword(text);
          setErrors(e => ({...e, password: undefined}));
        }}
        error={errors.password}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSignIn}
      />
      <TextButton
        label="Forgot password?"
        onPress={() => navigation.navigate('ForgotPassword')}
        style={{alignSelf: 'flex-end', marginTop: -6}}
      />
      <View style={{flex: 1, minHeight: 8}} />
      <Button label="Sign in" onPress={handleSignIn} loading={loading} />
      <View style={{flexDirection: 'row', justifyContent: 'center', gap: 8}}>
        <TextButton
          label="Privacy Policy"
          onPress={() => Linking.openURL(LEGAL_URLS.privacy)}
        />
        <TextButton
          label="Terms & Conditions"
          onPress={() => Linking.openURL(LEGAL_URLS.terms)}
        />
      </View>
      <FootLink
        text="New to Trakio?"
        link="Create an account"
        onPress={() => navigation.navigate('Signup')}
      />
    </AuthPage>
  );
};

export default SignInScreen;
