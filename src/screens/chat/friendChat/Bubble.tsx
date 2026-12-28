import React from 'react';
import {Pressable} from 'react-native';
import {useTokens} from '../../../providers/ThemeContext';
import {Message} from '../../../store';
import {T, toDate} from '../../../ui';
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
  return (
    <Pressable
      {...(mine ? null : reportOnHold(onReport))}
      style={{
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
      }}>
      <T v="body" color={fg}>
        {message.plaintext ?? ''}
      </T>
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
    </Pressable>
  );
};
