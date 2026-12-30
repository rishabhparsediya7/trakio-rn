import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {initializeChatKeys, KeyState} from '../../features/chat/security/keys';
import ChatRecoveryPrompt from './ChatRecoveryPrompt';

/** Check only when entering a private chat surface, including deep links. */
export default function ChatAccess({
  children,
  tab = false,
}: {
  children: React.ReactNode;
  tab?: boolean;
}) {
  const nav = useNavigation<any>();
  const [state, setState] = useState<KeyState | null>(null);
  const check = useCallback(() => {
    let active = true;
    setState(null);
    initializeChatKeys()
      .then(s => {
        if (active) setState(s);
      })
      .catch(() => {
        if (active) setState({kind: 'error'});
      });
    return () => {
      active = false;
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
