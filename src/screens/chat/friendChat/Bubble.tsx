import React from 'react';
import {Keyboard, Pressable, View, ViewStyle} from 'react-native';
import {useTokens} from '../../../providers/ThemeContext';
import {Message} from '../../../store';
import {T, toDate} from '../../../ui';
import {loadVoiceNote} from '../../../features/chat/api/voiceNotes';
import {parseVoiceMessage} from '../../../features/chat/voice';
import {VoicePlayer} from './VoicePlayer';
import {reportOnHold} from '../../shared/ReportSheet';

const clock = (iso: string) => {
  const d = toDate(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : `${String(d.getHours()).padStart(2, '0')}:${String(
        d.getMinutes(),
      ).padStart(2, '0')}`;
};

/** One message. Someone else's can be held to report it. */
export const Bubble = ({
  message,
  mine,
  onReport,
}: {
  message: Message;
  mine: boolean;
  onReport: () => void;
}) => {
  const t = useTokens();
  const [bg, fg] = mine ? [t.brand, t.onBrand] : [t.surface, t.text];
  const voice = parseVoiceMessage(message.plaintext);
  const style: ViewStyle = {
    alignSelf: mine ? 'flex-end' : 'flex-start',
    maxWidth: '78%',
    marginVertical: 3,
    paddingHorizontal: 15,
    paddingTop: 9,
    paddingBottom: 7,
    borderRadius: 22,
    borderBottomRightRadius: mine ? 6 : 22,
    borderBottomLeftRadius: mine ? 22 : 6,
    backgroundColor: bg,
  };
  const content = (
    <>
      {voice ? (
        <VoicePlayer
          audio={
            voice.kind === 'inline'
              ? voice.audio
              : async () => {
                  const peer = mine ? message.receiver_id : message.sender_id;
                  if (!peer) throw new Error('Sender unavailable');
                  return loadVoiceNote(message.id, peer, voice.audioNonce);
                }
          }
          seconds={voice.seconds}
          color={fg}
        />
      ) : (
        <T v="body" color={fg}>
          {message.plaintext ?? ''}
        </T>
      )}
      <T
        v="label"
        color={fg}
        style={{
          fontSize: 11,
          lineHeight: 14,
          opacity: 0.7,
          alignSelf: 'flex-end',
        }}>
        {clock(message.sent_at)}
      </T>
    </>
  );
  // The list leaves taps to whatever is pressable, so hide the keyboard here.
  return mine ? (
    <View style={style}>{content}</View>
  ) : (
    <Pressable
      {...reportOnHold(onReport)}
      onPress={Keyboard.dismiss}
      style={style}>
      {content}
    </Pressable>
  );
};
