import React from 'react';
import {View} from 'react-native';
import {useTokens} from '../../../providers/ThemeContext';
import {Icon, T, Tap, type IconName} from '../../../ui';

/** Actions remain next to the selected message, including near screen edges. */
export function MessageActionBar({
  pinned,
  onReply,
  onPin,
  onMore,
}: {
  pinned: boolean;
  onReply?: () => void;
  onPin?: () => void;
  onMore?: () => void;
}) {
  const t = useTokens();
  const items: {label: string; icon: IconName; action: () => void}[] = [
    ...(onReply
      ? [{label: 'Reply', icon: 'reply' as IconName, action: onReply}]
      : []),
    ...(onPin
      ? [
          {
            label: pinned ? 'Unpin' : 'Pin',
            icon: 'pin' as IconName,
            action: onPin,
          },
        ]
      : []),
    ...(onMore
      ? [{label: 'More', icon: 'more' as IconName, action: onMore}]
      : []),
  ];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        backgroundColor: t.surface,
        borderRadius: 18,
        padding: 5,
        marginBottom: 7,
        gap: 2,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 8,
        shadowOffset: {width: 0, height: 3},
      }}>
      {items.map(item => (
        <Tap
          key={item.label}
          accessibilityLabel={
            item.label === 'More'
              ? 'More message actions'
              : `${item.label} message`
          }
          onPress={item.action}
          style={{
            minWidth: 66,
            paddingHorizontal: 8,
            paddingVertical: 7,
            borderRadius: 13,
            alignItems: 'center',
            gap: 2,
          }}>
          <Icon name={item.icon} size={18} color={t.text} />
          <T v="labelSemi" color={t.text} style={{fontSize: 11}}>
            {item.label}
          </T>
        </Tap>
      ))}
    </View>
  );
}
