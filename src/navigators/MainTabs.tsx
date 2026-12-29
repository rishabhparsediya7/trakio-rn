import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useTokens} from '../providers/ThemeContext';
import Activity from '../screens/activity/Activity';
import {initializeChatKeys, KeyState} from '../features/chat/security/keys';
import ChatRecoveryPrompt from '../screens/chat/ChatRecoveryPrompt';
import Friends from '../screens/friends/Friends';
import Groups from '../screens/groups/Groups';
import Home from '../screens/home/Home';
import activityApi from '../services/activityApi';
import api from '../services/api';
import {Icon, IconName, T, Tap} from '../ui';
import {useAuthorizeNavigation} from './navigators';

export type TabStackParamList = {
  Home: undefined;
  Groups: undefined;
  Split: undefined;
  Friends: undefined;
  Activity: undefined;
};

const Tab = createBottomTabNavigator<TabStackParamList>();

// The middle slot is a button, not a page.
const Nothing = () => null;

const TABS: Record<string, {label: string; icon: IconName}> = {
  Home: {label: 'Home', icon: 'home'},
  Groups: {label: 'Groups', icon: 'groups'},
  Friends: {label: 'Friends', icon: 'friends'},
  Activity: {label: 'Activity', icon: 'activity'},
};

/** Floating pill: four tabs and the Split button in the middle. */
const TabBar = ({state, navigation}: BottomTabBarProps) => {
  const t = useTokens();
  const stack = useAuthorizeNavigation();
  const [unread, setUnread] = useState(0);

  const syncUnread = useCallback(async () => {
    try {
      const [inbox, feed] = await Promise.all([
        api.get('/api/notifications/me', {params: {limit: 1}}),
        activityApi.getUnreadCount(),
      ]);
      setUnread((inbox.data?.unreadCount ?? 0) + feed);
    } catch {
      // A missing badge is not worth an error.
    }
  }, []);

  useEffect(() => {
    syncUnread();
  }, [state.index, syncUnread]);

  return (
    <View
      pointerEvents="box-none"
      style={{position: 'absolute', left: 0, right: 0, bottom: 0}}>
      <LinearGradient
        pointerEvents="none"
        colors={[t.bg + '00', t.bg]}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 132,
        }}
      />
      <View
        style={{
          marginHorizontal: 14,
          marginBottom: 20,
          height: 76,
          padding: 6,
          borderRadius: 38,
          backgroundColor: t.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          shadowColor: t.shadow,
          shadowOpacity: 0.16,
          shadowRadius: 15,
          shadowOffset: {width: 0, height: 10},
          elevation: 10,
        }}>
        {state.routes.map((route, index) => {
          if (route.name === 'Split') {
            return (
              <Tap
                key={route.key}
                accessibilityLabel="New split"
                onPress={() => stack.navigate('NewSplit')}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: t.brand,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="plus" color={t.onBrand} size={24} weight={2.6} />
                <T
                  v="labelSemi"
                  color={t.onBrand}
                  style={{fontSize: 13, lineHeight: 15}}>
                  Split
                </T>
              </Tap>
            );
          }
          const tab = TABS[route.name];
          const on = state.index === index;
          const fg = on ? t.onBrandC : t.muted;
          return (
            <Tap
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{selected: on}}
              accessibilityLabel={
                tab.label +
                (route.name === 'Activity' && unread ? `, ${unread} new` : '')
              }
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!on && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              style={{
                width: 70,
                height: 64,
                borderRadius: 32,
                backgroundColor: on ? t.brandC : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
              }}>
              <View>
                <Icon name={tab.icon} color={fg} size={23} />
                {route.name === 'Activity' && unread > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -2,
                      right: -4,
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: t.owe,
                      borderWidth: 2,
                      borderColor: on ? t.brandC : t.surface,
                    }}
                  />
                ) : null}
              </View>
              <T
                v="labelSemi"
                color={fg}
                style={{fontSize: 13, lineHeight: 16}}>
                {tab.label}
              </T>
            </Tap>
          );
        })}
      </View>
    </View>
  );
};

const MainTabs = () => {
  const [keyState, setKeyState] = useState<KeyState | null>(null);
  useEffect(() => {
    initializeChatKeys()
      .then(setKeyState)
      .catch(() => setKeyState({kind: 'error'}));
  }, []);
  return (
    <>
      <Tab.Navigator
        tabBar={props => <TabBar {...props} />}
        screenOptions={{headerShown: false}}>
        <Tab.Screen name="Home" component={Home} />
        <Tab.Screen name="Groups" component={Groups} />
        <Tab.Screen name="Split" component={Nothing} />
        <Tab.Screen name="Friends" component={Friends} />
        <Tab.Screen name="Activity" component={Activity} />
      </Tab.Navigator>
      <ChatRecoveryPrompt
        state={keyState}
        onDone={() => setKeyState({kind: 'ready'})}
        onSkip={() => setKeyState(null)}
        onRetry={() =>
          initializeChatKeys()
            .then(setKeyState)
            .catch(() => setKeyState({kind: 'error'}))
        }
      />
    </>
  );
};

export default MainTabs;
