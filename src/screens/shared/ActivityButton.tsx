import React, {useCallback, useState} from 'react';
import {View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import activityApi from '../../services/activityApi';
import api from '../../services/api';
import {Icon, Tap} from '../../ui';

export function ActivityButton() {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const [unread, setUnread] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        api.get('/api/notifications/me', {params: {limit: 1}}),
        activityApi.getUnreadCount(),
      ])
        .then(([inbox, feed]) => {
          if (active) setUnread((inbox.data?.unreadCount ?? 0) + feed);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={unread ? `Activity, ${unread} new` : 'Activity'}
      onPress={() => nav.navigate('Activity')}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name="activity" color={t.text} size={25} />
      {unread > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: 5,
            right: 5,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: t.owe,
          }}
        />
      ) : null}
    </Tap>
  );
}
