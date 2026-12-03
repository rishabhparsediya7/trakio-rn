import React from 'react';
import {
  RefreshControl,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import {useTokens} from '../providers/ThemeContext';
import {IconButton} from './controls';
import {T} from './Text';

/** Back button, a title with an optional line under it, and a right slot. */
export const Header = ({
  title,
  sub,
  onBack,
  backIcon = 'back',
  right,
  big,
}: {
  title?: string;
  sub?: string;
  onBack?: () => void;
  backIcon?: 'back' | 'close';
  right?: React.ReactNode;
  big?: boolean;
}) => {
  const t = useTokens();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: big ? 64 : 52,
      }}>
      {onBack ? (
        <IconButton
          icon={backIcon}
          label={backIcon === 'close' ? 'Close' : 'Back'}
          onPress={onBack}
        />
      ) : null}
      <View style={{flex: 1, minWidth: 0}}>
        {title ? (
          <T v={big ? 'h1' : 'h3'} numberOfLines={1}>
            {title}
          </T>
        ) : null}
        {sub ? (
          <T v="label" color={t.muted} numberOfLines={1}>
            {sub}
          </T>
        ) : null}
      </View>
      {right}
    </View>
  );
};

/**
 * A full screen: background colour, safe areas, and a scrolling column with
 * the design's spacing. `footer` floats at the bottom over a fade.
 */
export const Screen = ({
  children,
  footer,
  refreshing,
  onRefresh,
  gap = 14,
  bottomSpace = 32,
  scroll = true,
  contentStyle,
  ...props
}: ScrollViewProps & {
  children: React.ReactNode;
  footer?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  gap?: number;
  bottomSpace?: number;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) => {
  const t = useTokens();
  // The app root already keeps clear of the status and navigation bars.
  const padding = {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: bottomSpace + (footer ? 96 : 0),
    gap,
  };
  return (
    <View style={{flex: 1, backgroundColor: t.bg}}>
      {scroll ? (
        <ScrollView
          {...props}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[padding, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={t.brand}
                colors={[t.brand]}
              />
            ) : undefined
          }>
          {children}
        </ScrollView>
      ) : (
        <View style={[{flex: 1}, padding, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          pointerEvents="box-none"
          style={{position: 'absolute', left: 20, right: 20, bottom: 24}}>
          {footer}
        </View>
      ) : null}
    </View>
  );
};
