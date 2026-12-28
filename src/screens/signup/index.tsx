import React, {useRef, useState} from 'react';
import {Linking, TextInput, View} from 'react-native';
import {LEGAL_URLS} from '../../constants/legal';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import {Button, T} from '../../ui';
import {
  AuthField,
  AuthPage,
  FootLink,
  FormError,
  GoogleButton,
  Heading,
  OrLine,
  PasswordRules,
  TextButton,
  passwordOk,
} from '../auth/kit';
import {googleSignIn} from '../signin/googleSigninUtil';

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

type Errors = Partial<
  Record<'first' | 'last' | 'email' | 'password' | 'form', string>
>;

const SignUpScreen = ({navigation}) => {
  const t = useTokens();
  const {signupWithPassword, signInWithGoogle} = useAuth();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const lastRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const clear = (key: keyof Errors) =>
    setErrors(e => ({...e, [key]: undefined, form: undefined}));

  const handleSignUp = async () => {
    const address = email.trim();
    const next: Errors = {
      first: first.trim() ? undefined : 'Enter your first name',
      last: last.trim() ? undefined : 'Enter your last name',
      email: !address
        ? 'Enter your email'
        : !isEmail(address)
        ? 'That doesn’t look like an email'
        : undefined,
      password: passwordOk(password)
        ? undefined
        : 'Your password needs everything below',
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      return;
    }
    setLoading(true);
    try {
      const result = await signupWithPassword({
        email: address,
        password,
        first_name: first.trim(),
        last_name: last.trim(),
      });
      if (result?.success) {
        navigation.navigate('OTPVerification', {
          email: address,
          signupToken: result.signupToken,
        });
      } else {
        setErrors({form: result?.message || 'Could not create your account.'});
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrors({});
    setGoogleLoading(true);
    try {
      const {success, userInfo} = await googleSignIn();
      if (!success) {
        setErrors({form: 'Google sign-in was cancelled or failed.'});
        return;
      }
      const response = await signInWithGoogle({
        idToken: userInfo?.data?.idToken || '',
      });
      if (!response?.success) {
        setErrors({
          form: response?.message || 'Could not sign up with Google.',
        });
      }
    } catch (error) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : 'Could not sign up with Google.',
      });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthPage
      onBack={() => navigation.goBack()}
      right={
        <T v="label" color={t.muted}>
          Step 1 of 2
        </T>
      }>
      <Heading
        title="Create your account"
        sub="Split with friends, and keep your own money in view."
      />
      <GoogleButton onPress={handleGoogle} loading={googleLoading} />
      <OrLine label="or with email" />
      <View style={{flexDirection: 'row', gap: 10}}>
        <View style={{flex: 1}}>
          <AuthField
            label="First name"
            value={first}
            onChangeText={text => {
              setFirst(text);
              clear('first');
            }}
            error={errors.first}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => lastRef.current?.focus()}
          />
        </View>
        <View style={{flex: 1}}>
          <AuthField
            label="Last name"
            inputRef={lastRef}
            value={last}
            onChangeText={text => {
              setLast(text);
              clear('last');
            }}
            error={errors.last}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        </View>
      </View>
      <AuthField
        label="Email"
        inputRef={emailRef}
        value={email}
        onChangeText={text => {
          setEmail(text);
          clear('email');
        }}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <AuthField
        label="Password"
        secret
        inputRef={passwordRef}
        value={password}
        onChangeText={text => {
          setPassword(text);
          clear('password');
        }}
        error={errors.password}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={handleSignUp}
      />
      <PasswordRules password={password} />
      <FormError text={errors.form} />
      <View style={{flex: 1, minHeight: 8}} />
      <Button label="Create account" onPress={handleSignUp} loading={loading} />
      <T v="label" color={t.muted} style={{textAlign: 'center', fontSize: 13}}>
        By continuing you agree to our
      </T>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        <TextButton
          label="Terms & Conditions"
          onPress={() => Linking.openURL(LEGAL_URLS.terms)}
        />
        <T v="label" color={t.muted}>and</T>
        <TextButton
          label="Privacy Policy"
          onPress={() => Linking.openURL(LEGAL_URLS.privacy)}
        />
      </View>
      <FootLink
        text="Already on Trakio?"
        link="Sign in"
        onPress={() => navigation.navigate('SignIn')}
      />
    </AuthPage>
  );
};

export default SignUpScreen;
