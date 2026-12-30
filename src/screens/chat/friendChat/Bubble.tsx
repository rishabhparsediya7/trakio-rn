import React, {useMemo, useRef} from 'react';
import {
  Animated,
  Keyboard,
  PanResponder,
  Pressable,
  View,
  ViewStyle,
} from 'react-native';
import {useTokens} from '../../../providers/ThemeContext';
import {Message} from '../../../store';
import {Icon, T, toDate} from '../../../ui';
import {loadVoiceNote} from '../../../features/chat/api/voiceNotes';
import {parseVoiceMessage} from '../../../features/chat/voice';
import {VoicePlayer} from './VoicePlayer';
import {reportOnHold} from '../../shared/ReportSheet';
import {MessageActionBar} from './MessageActionBar';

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
  onOptions,
  onSwipeReply,
  selected = false,
  pinned = false,
  onReply,
  onPin,
  onMore,
}: {
  message: Message;
  mine: boolean;
  onReport: () => void;
  onOptions?: () => void;
  onSwipeReply?: () => void;
  selected?: boolean;
  pinned?: boolean;
  onReply?: () => void;
  onPin?: () => void;
  onMore?: () => void;
}) => {
  const t = useTokens();
  const [bg, fg] = mine ? [t.brand, t.onBrand] : [t.surface, t.text];
  const voice = parseVoiceMessage(message.plaintext);
  const style: ViewStyle = {
    alignSelf: mine ? 'flex-end' : 'flex-start',
    maxWidth: onSwipeReply || selected ? '100%' : '78%',
    marginVertical: onSwipeReply || selected ? 0 : 3,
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
      {message.replyTo ? (
        <View
          style={{
            borderLeftWidth: 3,
            borderLeftColor: mine ? t.onBrand : t.brand,
            paddingLeft: 10,
            paddingVertical: 3,
            marginBottom: 8,
          }}>
          <T v="labelSemi" color={fg} numberOfLines={1}>
            {message.replyTo.isVoice ? 'Voice note' : message.replyTo.plaintext}
          </T>
        </View>
      ) : null}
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
  const body =
    mine && !onOptions ? (
      <View style={style}>{content}</View>
    ) : (
      <Pressable
        {...(onOptions
          ? {
              onLongPress: onOptions,
              accessibilityHint: 'Press and hold for message options',
              accessibilityActions: [
                {name: 'options', label: 'Message options'},
              ],
              onAccessibilityAction: onOptions,
            }
          : reportOnHold(onReport))}
        onPress={selected ? onOptions : Keyboard.dismiss}
        style={style}>
        {content}
      </Pressable>
    );
  if (!onSwipeReply && !selected) return body;
  return (
    <SwipeableBubble
      mine={mine}
      onReply={onSwipeReply}
      actions={
        selected ? (
          <MessageActionBar
            pinned={pinned}
            onReply={onReply}
            onPin={onPin}
            onMore={onMore}
          />
        ) : null
      }>
      {body}
    </SwipeableBubble>
  );
};

function SwipeableBubble({
  mine,
  onReply,
  actions,
  children,
}: {
  mine: boolean;
  onReply?: () => void;
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTokens();
  const offset = useRef(new Animated.Value(0)).current;
  const direction = mine ? -1 : 1;
  const pan = useMemo(() => {
    if (!onReply) return null;
    const reset = () =>
      Animated.spring(offset, {
        toValue: 0,
        useNativeDriver: true,
        speed: 22,
        bounciness: 4,
      }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        gesture.dx * direction > 14 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
      onPanResponderMove: (_, gesture) =>
        offset.setValue(
          direction * Math.min(72, Math.max(0, gesture.dx * direction)),
        ),
      onPanResponderRelease: (_, gesture) => {
        reset();
        if (gesture.dx * direction > 54) onReply();
      },
      onPanResponderTerminate: reset,
    });
  }, [direction, offset, onReply]);
  return (
    <View
      style={{
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        marginVertical: 3,
      }}>
      {actions}
      <View>
        {onReply ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: mine ? undefined : 8,
              right: mine ? 8 : undefined,
              top: '35%',
            }}>
            <Icon name="reply" color={t.brand} size={22} />
          </View>
        ) : null}
        <Animated.View
          {...(pan?.panHandlers ?? {})}
          style={{transform: [{translateX: offset}]}}>
          {children}
        </Animated.View>
      </View>
    </View>
  );
}
