import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useLoad} from '../../hooks/useLoad';
import api from '../../services/api';
import {decryptSingleMessage} from '../../features/chat/api/messages';
import {parseVoiceMessage} from '../../features/chat/voice';
import {readChatTimes} from '../../features/chat/security/readReceipts';
import socket from '../../utils/socket';
import {Header, Loading, Screen, SearchField, T, timeOf} from '../../ui';
import ChatCard from './ChatCard';
import ChatAccess from './ChatAccess';

function ChatList() {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const {user} = useAuth();
  const [query, setQuery] = useState('');
  const list = useLoad(async () => {
    const [response, read] = await Promise.all([
      api.get('/api/chat/conversations'),
      readChatTimes(user.userId),
    ]);
    const friends: {
      friendId: string;
      name: string;
      image: string | null;
      lastMessage: string | null;
      nonce: string | null;
      lastMessageTime: string | null;
      lastSenderId: string | null;
    }[] = response.data.conversations;
    return Promise.all(
      friends.map(async person => {
        let preview: string | null = null;
        if (person.lastMessage && person.nonce) {
          try {
            preview = await decryptSingleMessage(
              person.friendId,
              person.lastMessage,
              person.nonce,
            );
            if (parseVoiceMessage(preview ?? undefined)) preview = 'Voice note';
          } catch {}
        }
        const unread =
          !!person.lastMessageTime &&
          person.lastSenderId !== user.userId &&
          timeOf(person.lastMessageTime) > (read[person.friendId] ?? 0);
        return {...person, preview, unread};
      }),
    );
  }, [user.userId]);
  const reload = list.reload;
  useEffect(() => {
    // Socket payloads must not be interpreted as a pull-to-refresh request.
    const refresh = () => {
      void reload();
    };
    socket.on('receive-message', refresh);
    socket.on('relationships_changed', refresh);
    return () => {
      socket.off('receive-message', refresh);
      socket.off('relationships_changed', refresh);
    };
  }, [reload]);
  const q = query.trim().toLowerCase();
  const people = (list.data ?? []).filter(
    p => !q || p.name.toLowerCase().includes(q),
  );
  return (
    <Screen
      bottomSpace={120}
      refreshing={list.refreshing}
      onRefresh={() => reload(true)}>
      <Header title="Chats" big />
      <SearchField
        placeholder="Search friends"
        value={query}
        onChangeText={setQuery}
      />
      {!list.data && !list.error ? <Loading /> : null}
      {list.error ? <T color={t.muted}>{list.error}</T> : null}
      {list.data && !people.length ? (
        <View style={{paddingVertical: 32, gap: 8}}>
          <T v="h2">{q ? 'No matching friends' : 'No chats yet'}</T>
          <T color={t.muted}>
            {q ? 'Try another name.' : 'Add a friend to start a private chat.'}
          </T>
        </View>
      ) : null}
      <View>
        {people.map((chat, index) => (
          <ChatCard
            key={chat.friendId}
            chat={chat}
            first={index === 0}
            onPress={() =>
              nav.navigate('FriendChat', {
                id: chat.friendId,
                name: chat.name,
                photo: chat.image,
              })
            }
          />
        ))}
      </View>
    </Screen>
  );
}

export default function Chats() {
  return (
    <ChatAccess tab>
      <ChatList />
    </ChatAccess>
  );
}
