import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useState} from 'react';
import {View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi from '../../services/moneyApi';
import {
  Button,
  Card,
  Empty,
  Field,
  Header,
  Loading,
  Screen,
  SectionLabel,
  Sheet,
  T,
  Tap,
  monthName,
  rupees,
  useSnack,
} from '../../ui';
import {
  CategoryTile,
  LimitBar,
  SpendRow,
  asMoney,
  digits,
  isNearly,
  restOfMonth,
  shortCategory,
} from './parts';

/** One category this month: what went in, what is left, and its limit. */
const MoneyCategory = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {categoryId} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'MoneyCategory'>>().params;
  const [amount, setAmount] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const summary = useLoad(() => moneyApi.summary(), [categoryId]);
  const spends = useLoad(
    () =>
      moneyApi.list({
        filter: 'month',
        categoryId: String(categoryId),
        limit: 100,
      }),
    [categoryId],
  );
  const reload = (pull = false) => {
    summary.reload(pull);
    spends.reload();
  };

  const category = summary.data?.byCategory.find(
    c => c.categoryId === categoryId,
  );
  if (!category) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} title="My money" />
        {summary.data ? (
          <Empty title="Nothing here this month" />
        ) : summary.error ? (
          <Empty title={summary.error} />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const {name, amount: spent, limit, lastMonth} = category;
  const now = new Date();
  const month = monthName(now);
  const left = limit === null ? 0 : limit - spent;
  const over = limit !== null && left < 0;
  const nearly = isNearly(spent, limit);
  const [bg, ink] = over ? [t.oweC, t.onOweC] : [t.money, t.onMoney];

  const saveLimit = async (next: number | null) => {
    setBusy(true);
    try {
      await moneyApi.setLimit(categoryId, next);
      setAmount(null);
      reload();
      say(
        next
          ? `${rupees(next)} a month for ${shortCategory(name)}`
          : 'Limit removed',
      );
    } catch (e) {
      say(errorText(e, 'Could not save the limit'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen refreshing={summary.refreshing} onRefresh={() => reload(true)}>
      <Header onBack={() => nav.goBack()} title={name} />

      <View
        style={{
          padding: 22,
          borderRadius: 32,
          backgroundColor: bg,
          gap: 16,
        }}>
        <View
          style={{
            minHeight: 34,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <T v="body" color={ink}>
            Spent in {month}
          </T>
          {limit ? (
            <View
              style={{
                height: 34,
                paddingHorizontal: 14,
                borderRadius: 17,
                backgroundColor: over ? t.onOweC : nearly ? t.oweC : t.moneyC,
                justifyContent: 'center',
              }}>
              <T
                v="labelSemi"
                color={over ? t.oweC : nearly ? t.onOweC : t.onMoneyC}>
                {over
                  ? `${rupees(left)} over`
                  : `${Math.floor((spent / limit) * 100)}% used`}
              </T>
            </View>
          ) : null}
        </View>
        <View style={{flexDirection: 'row', alignItems: 'baseline', gap: 10}}>
          <T
            v="hero"
            color={ink}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{flexShrink: 1}}>
            {rupees(spent)}
          </T>
          {limit ? (
            <T v="bodySemi" color={ink}>
              of {rupees(limit)}
            </T>
          ) : null}
        </View>
        {limit ? (
          <View style={{flexDirection: 'row'}}>
            <LimitBar
              amount={spent}
              limit={limit}
              height={16}
              fill={over ? t.onOweC : nearly ? t.oweC : t.moneyC}
              track={
                // See-through on the dark card, a soft shade on the others.
                over || t.dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.22)'
              }
            />
          </View>
        ) : null}
        <T v="body" color={ink}>
          {!limit
            ? categoryId
              ? 'No limit on this category.'
              : 'These have no category yet.'
            : over
            ? `You planned ${rupees(limit)} for ${month}.`
            : left === 0
            ? 'Nothing left for this month.'
            : `${rupees(left)} left ${restOfMonth()}.`}
        </T>
      </View>

      {categoryId ? (
        <Tap
          onPress={() => setAmount(limit ? String(limit) : '')}
          style={{
            height: 56,
            borderRadius: 22,
            backgroundColor: t.moneyC,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <T v="bodyBold" color={t.onMoneyC}>
            {limit ? 'Change limit' : 'Set a limit'}
          </T>
        </Tap>
      ) : null}

      <SectionLabel>This month</SectionLabel>
      <Card>
        {!spends.data ? <Loading /> : null}
        {spends.data?.expenses.map((x, i) => (
          <SpendRow
            key={`${x.kind}-${x.id}`}
            spend={x}
            first={!i}
            onPress={() =>
              x.kind === 'personal'
                ? nav.navigate('EditExpense', {spend: x})
                : nav.navigate('ExpenseDetail', {splitId: x.id})
            }
          />
        ))}
        {spends.data && !spends.data.expenses.length ? (
          <Empty title="Nothing spent yet" />
        ) : null}
      </Card>

      <Sheet
        visible={amount !== null}
        onClose={() => setAmount(null)}
        label={`Limit for ${shortCategory(name)}`}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
          <CategoryTile name={name} />
          <View style={{flex: 1}}>
            <T v="h2">Limit for {shortCategory(name)}</T>
            <T v="label" color={t.muted}>
              You spent {rupees(lastMonth)} in{' '}
              {monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1))}.
            </T>
          </View>
        </View>
        <View style={{gap: 8}}>
          <T v="labelSemi" color={t.muted}>
            Each month
          </T>
          <Field
            accessibilityLabel="Limit each month"
            placeholder="₹0"
            keyboardType="decimal-pad"
            maxLength={11}
            value={asMoney(amount ?? '')}
            onChangeText={text => setAmount(digits(text))}
          />
        </View>
        <T v="label" color={t.muted}>
          Stays the same every month until you change it.
          {summary.data?.reminders
            ? ' You hear from us at 80% and when it runs out.'
            : ''}
        </T>
        <View style={{gap: 6}}>
          <Button
            label="Save limit"
            tone="money"
            loading={busy}
            disabled={!(Number(amount) >= 1)}
            onPress={() => saveLimit(Number(amount))}
          />
          {limit ? (
            <Tap
              onPress={() => saveLimit(null)}
              disabled={busy}
              style={{
                height: 48,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <T v="bodySemi" color={t.owe}>
                Remove limit
              </T>
            </Tap>
          ) : null}
        </View>
      </Sheet>
    </Screen>
  );
};

export default MoneyCategory;
