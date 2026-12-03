import {NavigationContext} from '@react-navigation/native';
import React from 'react';
import {StyleProp, TextStyle, View, ViewStyle} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {IconButton, T} from '../../ui';

interface HeaderProps {
  title?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  showCrossButton?: boolean;
  onCrossPress?: () => void;
  headerStyle?: StyleProp<ViewStyle>;
  headerTitleStyle?: StyleProp<TextStyle>;
  rightComponent?: React.ReactNode;
  /** Older screens pass these; the new header has no drawer, bell or avatar. */
  showBack?: boolean;
  showImage?: boolean;
  image?: string;
  showNotification?: boolean;
  onNotificationPress?: () => void;
  notificationCount?: number;
  showDrawerButton?: boolean;
  onDrawerPress?: () => void;
}

/** The header for screens outside the main tabs, drawn like the new ones. */
const Header: React.FC<HeaderProps> = ({
  title,
  showBackButton = false,
  onBackPress,
  showCrossButton = false,
  onCrossPress,
  headerStyle,
  headerTitleStyle,
  rightComponent,
}) => {
  const t = useTokens();
  const navigation = React.useContext(NavigationContext) as any;
  const back = () => {
    if (onBackPress) {onBackPress();}
    else if (navigation?.canGoBack()) {navigation.goBack();}
  };
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          minHeight: 52,
          paddingHorizontal: 20,
          paddingVertical: 8,
          backgroundColor: t.bg,
        },
        headerStyle,
      ]}>
      {showBackButton ? (
        <IconButton icon="back" label="Back" onPress={back} />
      ) : null}
      <View style={{flex: 1, minWidth: 0}}>
        {title ? (
          <T v="h3" numberOfLines={1} style={headerTitleStyle}>
            {title}
          </T>
        ) : null}
      </View>
      {rightComponent}
      {showCrossButton ? (
        <IconButton icon="close" label="Close" onPress={onCrossPress ?? back} />
      ) : null}
    </View>
  );
};

export default Header;
