import React from 'react';
import {View} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {Period} from '../../services/moneyApi';
import {Icon, T, Tap, monthName} from '../../ui';

export const monthLabel = ({year, month}: Period) =>
  `${monthName(new Date(year, month - 1, 1))} ${year}`;

export const shiftMonth = ({year, month}: Period, step: number): Period => {
  const date = new Date(year, month - 1 + step, 1);
  return {year: date.getFullYear(), month: date.getMonth() + 1};
};

export const MonthPicker = ({
  period,
  current,
  onChange,
}: {
  period: Period;
  current: boolean;
  onChange: (period: Period) => void;
}) => {
  const t = useTokens();
  const arrow = (step: number, disabled: boolean) => (
    <Tap
      disabled={disabled}
      accessibilityLabel={step < 0 ? 'Previous month' : 'Next month'}
      onPress={() => onChange(shiftMonth(period, step))}
      style={{
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : 1,
      }}>
      <View style={{transform: [{rotate: step < 0 ? '180deg' : '0deg'}]}}>
        <Icon name="chevron" color={t.text} size={22} />
      </View>
    </Tap>
  );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: t.surface,
        borderRadius: 24,
      }}>
      {arrow(-1, period.year === 2000 && period.month === 1)}
      <T
        v="bodyBold"
        accessibilityLiveRegion="polite"
        style={{flex: 1, textAlign: 'center'}}>
        {monthLabel(period)}
      </T>
      {arrow(1, current)}
    </View>
  );
};
