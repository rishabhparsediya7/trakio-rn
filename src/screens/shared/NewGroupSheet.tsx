import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import groupApi from '../../services/groupApi';
import {
  Button,
  Field,
  GROUP_TYPES,
  Icon,
  Sheet,
  T,
  Tap,
  useSnack,
} from '../../ui';

/** Name a group, pick what kind it is, and open it. */
export const NewGroupSheet = ({
  visible,
  onClose,
  initialName = '',
  initialType = 'trip',
}: {
  visible: boolean;
  onClose: () => void;
  /** Starter templates fill these in. */
  initialName?: string;
  initialType?: string;
}) => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const say = useSnack();
  const [name, setName] = useState('');
  const [type, setType] = useState('trip');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setType(initialType);
    }
  }, [visible, initialName, initialType]);

  const create = async () => {
    if (!name.trim()) {
      return;
    }
    setBusy(true);
    try {
      const group = await groupApi.create({name: name.trim(), type});
      setName('');
      onClose();
      nav.navigate('Group', {groupId: group.id});
    } catch (e) {
      say(errorText(e, 'Could not create the group'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} label="New group">
      <T v="h2">New group</T>
      <Field
        placeholder="Group name"
        value={name}
        onChangeText={setName}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={create}
      />
      <View style={{flexDirection: 'row', gap: 6}}>
        {GROUP_TYPES.map(g => {
          const on = g.key === type;
          return (
            <View key={g.key} style={{flex: 1}}>
              <Tap
                onPress={() => setType(g.key)}
                accessibilityState={{selected: on}}
                accessibilityLabel={g.label}
                style={{
                  height: 72,
                  borderRadius: on ? 24 : 14,
                  backgroundColor: on ? t.brand : t.surface2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}>
                <Icon name={g.icon} size={22} color={on ? t.onBrand : t.text} />
                <T v="labelSemi" color={on ? t.onBrand : t.text}>
                  {g.label}
                </T>
              </Tap>
            </View>
          );
        })}
      </View>
      <Button
        label="Create group"
        onPress={create}
        disabled={!name.trim()}
        loading={busy}
      />
    </Sheet>
  );
};
