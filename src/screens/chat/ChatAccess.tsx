import React, {useCallback, useRef, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {initializeChatKeys, KeyState} from '../../features/chat/security/keys';
import {useAuth} from '../../providers/AuthProvider';
import ChatRecoveryPrompt from './ChatRecoveryPrompt';

/** Check only when entering a private chat surface, including deep links. */
export default function ChatAccess({
  children,
  tab = false,
}: {
  children: React.ReactNode;
  tab?: boolean;
}) {
  const {user, isAuthenticated} = useAuth();
  if (!isAuthenticated || !user.userId) return null;
  // A different account must never inherit the previous account's ready state
  // or the chat list mounted below it.
  return <AccountChatAccess key={user.userId} tab={tab}>{children}</AccountChatAccess>;
}

function AccountChatAccess({
  children,
  tab,
}: {
  children: React.ReactNode;
  tab: boolean;
}) {
  const nav = useNavigation<any>();
  const [state, setState] = useState<KeyState | null>(null);
  const checkId = useRef(0);
  const check = useCallback(() => {
    const id = ++checkId.current;
    // Keep verified content mounted while checking again on focus.
    setState(previous => previous?.kind === 'ready' ? previous : null);
    initializeChatKeys()
      .then(s => {
        if (id === checkId.current) setState(s);
      })
      .catch(() => {
        if (id === checkId.current) setState({kind: 'error'});
      });
    return () => {
      checkId.current++;
    };
  }, []);
  useFocusEffect(check);
  const recheck = () => {
    check();
  };
  return (
    <>
      {state?.kind === 'ready' ? children : null}
      <ChatRecoveryPrompt
        state={state}
        onDone={recheck}
        onRetry={recheck}
        onSkip={() => {
          setState(null);
          if (tab) nav.navigate('Home');
          else if (nav.canGoBack()) nav.goBack();
        }}
      />
    </>
  );
}
