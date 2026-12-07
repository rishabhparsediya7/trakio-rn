import 'react-native-gesture-handler';
import {AppRegistry, Platform} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, {EventType} from '@notifee/react-native';
import App from './App';
import {name as appName} from './app.json';
import {displayNotification} from './src/services/notificationService';
import {openFromNotification} from './src/navigators/notificationRouting';

if (Platform.OS === 'android') {
  // In the background Android shows pushes that have a title and body by
  // itself. Showing them here too made every push appear twice, so only
  // data-only messages are drawn here.
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    const {notification, data} = remoteMessage;
    if (notification || !data?.title) {
      return;
    }
    await displayNotification(
      String(data.title),
      String(data.body ?? ''),
      data,
    );
  });

  // A tap on a notification the app drew, while the app is in the background.
  notifee.onBackgroundEvent(async ({type, detail}) => {
    if (type === EventType.PRESS) {
      openFromNotification(detail.notification?.data);
    }
  });
}

AppRegistry.registerComponent(appName, () => App);
