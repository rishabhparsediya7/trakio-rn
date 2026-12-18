import {useFocusEffect} from '@react-navigation/native';
import {useCallback} from 'react';
import {setViewing} from '../utils/socket';

/** Tells the server this chat is on screen while the screen has focus. */
export function useViewingChat(chat: string | null) {
  useFocusEffect(
    useCallback(() => {
      if (!chat) {
        return;
      }
      setViewing(chat);
      return () => setViewing(null);
    }, [chat]),
  );
}
