import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {useTokens} from '../providers/ThemeContext';
import Onboarding from '../screens/onboarding';
import SignInScreen from '../screens/signin';
import SignUpScreen from '../screens/signup';
import OtpVerificationScreen from '../screens/otpVerification';
import ForgotPassword from '../screens/forgotPassword';
import ForgotPasswordOTPVerificationScreen from '../screens/forgotPassword/otpVerification';
import ForgotPasswordResetScreen from '../screens/forgotPassword/resetPassword';

export type UnauthorizeNavigationStackList = {
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
  OTPVerification: {email: string; signupToken: string};
  SignIn: undefined;
  SignUp: undefined;
  OtpVerification: undefined;
  ForgotPassword: undefined;
  ForgotPasswordOTPVerification: {email: string};
  ForgotPasswordReset: {email: string; otp: string};
};

const UnauthorizeNavigationStack =
  createStackNavigator<UnauthorizeNavigationStackList>();

const UnauthorizeNavigation = () => {
  const t = useTokens();
  return (
    <UnauthorizeNavigationStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: {backgroundColor: t.bg},
        animation: 'slide_from_right',
      }}>
      <UnauthorizeNavigationStack.Screen
        name="Onboarding"
        component={Onboarding}
      />
      <UnauthorizeNavigationStack.Screen
        name="SignIn"
        component={SignInScreen}
      />
      <UnauthorizeNavigationStack.Screen
        name="Signup"
        component={SignUpScreen}
      />
      <UnauthorizeNavigationStack.Screen
        name="OTPVerification"
        component={OtpVerificationScreen}
      />
      <UnauthorizeNavigationStack.Screen
        name="ForgotPassword"
        component={ForgotPassword}
      />
      <UnauthorizeNavigationStack.Screen
        name="ForgotPasswordOTPVerification"
        component={ForgotPasswordOTPVerificationScreen}
      />
      <UnauthorizeNavigationStack.Screen
        name="ForgotPasswordReset"
        component={ForgotPasswordResetScreen}
      />
    </UnauthorizeNavigationStack.Navigator>
  );
};

export default UnauthorizeNavigation;
