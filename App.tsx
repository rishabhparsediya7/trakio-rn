import {BottomSheetModalProvider} from '@gorhom/bottom-sheet';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {NavigationContainer} from '@react-navigation/native';
import {Buffer} from 'buffer';
import {useEffect, useState} from 'react';
import {Platform, StyleSheet, Text, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import 'react-native-get-random-values';
import {SafeAreaView} from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import ErrorBoundary from './src/components/ErrorBoundary';
import AuthorizeNavigation from './src/navigators/authorizeStack';
import UnauthorizeNavigation from './src/navigators/unauthorizeStack';
import AuthProvider, {useAuth} from './src/providers/AuthProvider';
import {darkTheme, lightTheme} from './src/providers/Theme';
import {ThemeProvider, useTheme} from './src/providers/ThemeContext';
import UserProvider from './src/providers/UserContext';
import socket from './src/utils/socket';
import {
  flushPendingNotification,
  navigationRef,
} from './src/navigators/notificationRouting';
import {listenForNotificationTaps} from './src/services/notificationService';
import {SnackProvider} from './src/ui';

declare const process: {
  env: {
    GOOGLE_WEB_CLIENT_ID: string;
    GOOGLE_IOS_CLIENT_ID: string;
    [key: string]: string | undefined;
  };
};
declare const global: {
  Buffer: any;
};

if (Platform.OS === 'android') {
  GoogleSignin.configure({
    webClientId: process.env.GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.GOOGLE_IOS_CLIENT_ID,
    offlineAccess: true,
    forceCodeForRefreshToken: true,
  });
}

if (typeof global.Buffer === 'undefined') {
  global.Buffer = Buffer;
}

const RootNavigator = () => {
  const {isAuthenticated} = useAuth();
  // Swapping in the signed-in screens doesn't count as a navigation change,
  // so a notification tapped while the app was starting is opened here.
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    const timer = setTimeout(flushPendingNotification, 0);
    return () => clearTimeout(timer);
  }, [isAuthenticated]);
  return isAuthenticated ? <AuthorizeNavigation /> : <UnauthorizeNavigation />;
};

const AppContent = ({fallbackUI}: {fallbackUI: any}) => {
  const {theme} = useTheme();
  const isDark = theme === 'dark';
  const colors = isDark ? darkTheme : lightTheme;

  // React Navigation Theme
  const navTheme = {
    dark: isDark,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.cardBackground,
      text: colors.text,
      border: colors.border || '#E5E7EB',
      notification: colors.primary,
    },
  };

  return (
    <ErrorBoundary fallback={fallbackUI}>
      <GestureHandlerRootView
        style={[styles.container, {backgroundColor: colors.background}]}>
        <BottomSheetModalProvider>
          <SafeAreaView
            style={[
              StyleSheet.absoluteFill,
              {backgroundColor: colors.background},
            ]}
            edges={['top', 'right', 'bottom', 'left']}>
            <AuthProvider>
              <UserProvider>
                <SnackProvider>
                  <NavigationContainer
                    ref={navigationRef}
                    theme={navTheme as any}
                    onReady={flushPendingNotification}
                    onStateChange={flushPendingNotification}>
                    <RootNavigator />
                    <Toast />
                  </NavigationContainer>
                </SnackProvider>
              </UserProvider>
            </AuthProvider>
          </SafeAreaView>
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
};

const App = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const fallbackUI = (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Oops! Something went wrong</Text>
      <Text style={styles.errorText}>
        The app encountered an unexpected error. Please restart the application.
      </Text>
    </View>
  );
  useEffect(() => listenForNotificationTaps(), []);

  useEffect(() => {
    async function init() {
      const userId = await AsyncStorage.getItem('userId');
      setUserId(userId);
      if (userId) {
        socket.connect();
      }
    }
    init();
    return () => {
      socket.disconnect();
    };
  }, [userId]);

  return (
    <ThemeProvider>
      <AppContent fallbackUI={fallbackUI} />
    </ThemeProvider>
  );
};

export default App;
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#000',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
  },
});
