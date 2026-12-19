import React from 'react';
import {View} from 'react-native';
import {useTokens} from '../../providers/ThemeContext';
import {CategorySpend, Spend} from '../../services/moneyApi';
import {Icon, T, Tap, categoryIcon, rupees, shortDate} from '../../ui';

/** A limit turns orange from here on, and a reminder is sent. */
const NEARLY = 0.8;

export const isNearly = (amount: number, limit: number | null) =>
  !!limit && amount >= limit * NEARLY;

/** "Food & Dining" reads as "Food" in a short title. */
export const shortCategory = (name: string) => name.split(' & ')[0];

/** "for the next 12 days", counted to the end of this month. */
export const restOfMonth = () => {
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const days = last - d.getDate();
  return days === 0
    ? 'for today'
    : days === 1
    ? 'until tomorrow'
    : `for the next ${days} days`;
};

/** Only digits and a decimal point, as typed into an amount field. */
export const digits = (text: string) => text.replace(/[^\d.]/g, '');

/** What was typed, as money: "20000" shows as "₹20,000". */
export const asMoney = (typed: string) => {
  if (!typed) {
    return '';
  }
  const [whole, ...cents] = typed.split('.');
  return (
    rupees(Number(whole)) +
    (cents.length ? `.${cents.join('').slice(0, 2)}` : '')
  );
};

export const CategoryTile = ({name}: {name?: string | null}) => {
  const t = useTokens();
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 16,
        backgroundColor: t.moneyC,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={categoryIcon(name)} color={t.onMoneyC} />
    </View>
  );
};

/** How much of a limit is used. Full when it is used up or passed. */
export const LimitBar = ({
  amount,
  limit,
  fill,
  track,
  height = 8,
}: {
  amount: number;
  limit: number;
  fill: string;
  track: string;
  height?: number;
}) => (
  <View
    style={{
      flexGrow: 1,
      height,
      borderRadius: height / 2,
      backgroundColor: track,
      overflow: 'hidden',
    }}>
    <View
      style={{
        width: `${Math.min(100, (amount / limit) * 100)}%`,
        height,
        borderRadius: height / 2,
        backgroundColor: fill,
      }}
    />
  </View>
);

/** A category with what was spent on it and what is left of its limit. */
export const CategoryRow = ({
  category: {name, amount, limit},
  historical,
  first,
  onPress,
}: {
  category: CategorySpend;
  historical?: boolean;
  first: boolean;
  onPress: () => void;
}) => {
  const t = useTokens();
  const nearly = isNearly(amount, limit);
  const left = (limit ?? 0) - amount;
  const status = !limit
    ? historical
      ? 'No limit on record'
      : 'No limit'
    : left < 0
    ? `${rupees(left)} over`
    : `${rupees(left)} left`;
  return (
    <Tap
      onPress={onPress}
      scaleTo={0.98}
      accessibilityLabel={`${name}. ${rupees(amount)} spent. ${status}`}
      style={{
        height: 76,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.line,
      }}>
      <CategoryTile name={name} />
      <View style={{flex: 1, minWidth: 0, gap: 3}}>
        <View style={{flexDirection: 'row', gap: 8}}>
          <T v="bodySemi" numberOfLines={1} style={{flex: 1}}>
            {name}
          </T>
          <T v="bodyBold">{rupees(amount)}</T>
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
          {limit ? (
            <View style={{flex: 1, flexDirection: 'row'}}>
              <LimitBar
                amount={amount}
                limit={limit}
                fill={nearly ? t.owe : t.money}
                track={t.surface2}
              />
            </View>
          ) : null}
          <T
            v={nearly ? 'labelSemi' : 'label'}
            color={nearly ? t.owe : t.muted}>
            {status}
          </T>
        </View>
      </View>
    </Tap>
  );
};

/** One thing you spent on, or your share of a split. */
export const SpendRow = ({
  spend,
  first,
  onPress,
  withCategory,
}: {
  spend: Spend;
  first: boolean;
  onPress: () => void;
  withCategory?: boolean;
}) => {
  const t = useTokens();
  const {kind, description, category, groupName, expenseDate, amount} = spend;
  const about =
    kind === 'split'
      ? `Your share${groupName ? `, ${groupName}` : ''}`
      : withCategory
      ? category ?? 'Uncategorised'
      : null;
  return (
    <Tap
      scaleTo={0.98}
      onPress={onPress}
      style={{
        height: 66,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.line,
      }}>
      {withCategory ? <CategoryTile name={category} /> : null}
      <View style={{flex: 1, minWidth: 0}}>
        <T v="bodySemi" numberOfLines={1}>
          {description || category || 'Expense'}
        </T>
        <T v="label" color={t.muted} numberOfLines={1}>
          {about ? `${about} · ` : ''}
          {shortDate(expenseDate)}
        </T>
      </View>
      <T v="bodyBold">{rupees(Number(amount))}</T>
    </Tap>
  );
};
