import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {Avatar, T, Tap, timeAgo} from '../../ui';

export type ChatCardItem = {
  friendId: string;
  name: string;
  image: string | null;
  preview: string | null;
  lastMessage: string | null;
  lastMessageTime: string | null;
  unread: boolean;
};

export default function ChatCard({
  chat,
  first,
  onPress,
}: {
  chat: ChatCardItem;
  first: boolean;
  onPress: () => void;
}) {
  const t = useTokens();
  return (
    <Tap
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 80,
      }}>
      {!first ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 66,
            right: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: t.line,
          }}
        />
      ) : null}
      <Avatar
        id={chat.friendId}
        name={chat.name}
        photo={chat.image}
        size={52}
        fill={t.brandC}
        ink={t.onBrandC}
      />
      <View style={{flex: 1, gap: 4}}>
        <T v="bodySemi" numberOfLines={1}>
          {chat.name}
        </T>
        <T v="label" color={t.muted} numberOfLines={1}>
          {chat.preview ?? (chat.lastMessage ? 'Private message' : 'Start a chat')}
        </T>
      </View>
      <View style={{alignItems: 'flex-end', gap: 6}}>
        {chat.lastMessageTime ? (
          <T v="label" color={t.muted}>
            {timeAgo(chat.lastMessageTime)}
          </T>
        ) : null}
        {chat.unread ? (
          <View
            accessibilityLabel="Unread message"
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: t.brand,
            }}
          />
        ) : null}
      </View>
    </Tap>
  );
}
