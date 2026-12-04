import React, {useRef, useState} from 'react';
import {TextInput, View} from 'react-native';
import {
  NavigationProp,
  RouteProp,
  useNavigation,
} from '@react-navigation/native';
import {UnauthorizeNavigationStackList} from '../../navigators/unauthorizeStack';
import api from '../../services/api';
import {Button, useSnack} from '../../ui';
import {
  AuthField,
  AuthPage,
  FormError,
  Heading,
  HeadingArt,
  PasswordRules,
  apiMessage,
  passwordOk,
} from '../auth/kit';

type Props = {
  route: RouteProp<UnauthorizeNavigationStackList, 'ForgotPasswordReset'>;
};

/** The last step of a forgotten password: choose a new one. */
const ForgotPasswordResetScreen = ({route}: Props) => {
  const email = route?.params?.email ?? '';
  const otp = route?.params?.otp ?? '';
  const navigation =
    useNavigation<NavigationProp<UnauthorizeNavigationStackList>>();
  const say = useSnack();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [errors, setErrors] = useState<{
    password?: string;
    again?: string;
    form?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const againRef = useRef<TextInput>(null);

  const save = async () => {
    const next = {
      password: passwordOk(password)
        ? undefined
        : 'Your password needs everything below',
      again:
        again && again !== password
          ? 'The two passwords don’t match'
          : undefined,
    };
    if (!again && !next.password) {
      next.again = 'Type the new password again';
    }
    setErrors(next);
    if (next.password || next.again) {
      return;
    }
    setLoading(true);
    try {
      const {data} = await api.post('/api/auth/reset-password', {
        email,
        otp,
        newPassword: password,
      });
      if (data?.success === false) {
        setErrors({form: data?.message || 'Could not save the password.'});
        return;
      }
      say('Password changed. Sign in with the new one.');
      navigation.navigate('SignIn');
    } catch (err) {
      setErrors({form: apiMessage(err, 'Could not save the password.')});
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage onBack={() => navigation.goBack()}>
      <View style={{height: 4}} />
      <HeadingArt icon="lock" />
      <Heading
        title="Set a new password"
        sub="Make it one you don’t use anywhere else."
      />
      <View style={{height: 6}} />
      <AuthField
        label="New password"
        secret
        value={password}
        onChangeText={text => {
          setPassword(text);
          setErrors(e => ({...e, password: undefined, form: undefined}));
        }}
        error={errors.password}
        autoFocus
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => againRef.current?.focus()}
      />
      <PasswordRules password={password} />
      <AuthField
        label="Type it again"
        secret
        inputRef={againRef}
        value={again}
        onChangeText={text => {
          setAgain(text);
          setErrors(e => ({...e, again: undefined, form: undefined}));
        }}
        error={errors.again}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <FormError text={errors.form} />
      <View style={{flex: 1, minHeight: 8}} />
      <Button label="Save new password" onPress={save} loading={loading} />
    </AuthPage>
  );
};

export default ForgotPasswordResetScreen;
