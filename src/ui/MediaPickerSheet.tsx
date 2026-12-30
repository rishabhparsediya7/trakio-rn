import React from 'react';
import {View} from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  Asset,
} from 'react-native-image-picker';
import {Icon, Sheet, T, Tap} from './index';
import {useTokens} from '../providers/ThemeContext';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  onPhoto: (asset: Asset) => void;
  onPdf?: () => void;
  onRemove?: () => void;
};

export const MediaPickerSheet = ({
  visible,
  onClose,
  title,
  onPhoto,
  onPdf,
  onRemove,
}: Props) => {
  const t = useTokens();
  const choose = async (source: 'camera' | 'library') => {
    onClose();
    const result =
      source === 'camera'
        ? await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1600,
            maxHeight: 1600,
          })
        : await launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1600,
            maxHeight: 1600,
          });
    if (result.assets?.[0]) onPhoto(result.assets[0]);
  };
  const row = (
    label: string,
    icon: 'camera' | 'image' | 'file' | 'trash',
    action: () => void,
  ) => (
    <Tap
      accessibilityLabel={label}
      onPress={action}
      style={{
        height: 56,
        borderRadius: 20,
        backgroundColor: t.surface2,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}>
      <Icon name={icon} size={22} color={t.text} />
      <T v="bodySemi">{label}</T>
    </Tap>
  );
  return (
    <Sheet visible={visible} onClose={onClose} label={title}>
      <View style={{gap: 12}}>
        <T v="h2">{title}</T>
        {row('Take photo', 'camera', () => {
          void choose('camera');
        })}
        {row('Choose from gallery', 'image', () => {
          void choose('library');
        })}
        {onPdf &&
          row('Choose PDF', 'file', () => {
            onClose();
            onPdf();
          })}
        {onRemove &&
          row('Remove photo', 'trash', () => {
            onClose();
            onRemove();
          })}
      </View>
    </Sheet>
  );
};
