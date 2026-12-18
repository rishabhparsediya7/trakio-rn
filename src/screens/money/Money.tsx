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
  Icon,
  Header,
  Loading,
  Screen,
  Segmented,
  SettingRow,
  Sheet,
  T,
  Tap,
  monthName,
  rupees,
  useSnack,
} from '../../ui';
import {CategoryRow, SpendRow, asMoney, digits} from './parts';
import {generateAndShareExpenseReport} from '../../utils/fileUtil';

type Tab = 'over' | 'list' | 'report';

/** Your own money: this month's plan, spending, categories and reports. */
const Money = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const route = useRoute<RouteProp<AuthorizeNavigationStackList, 'Money'>>();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'over');
  const [planning, setPlanning] = useState(false);
  const [budget, setBudget] = useState('');
  const [income, setIncome] = useState('');
  const [reminders, setReminders] = useState(true);
  const [exporting, setExporting] = useState(false);

  const summary = useLoad(() => moneyApi.summary());
  const spends = useLoad(() => moneyApi.list({filter: 'month', limit: 100}));

  const s = summary.data;
  const month = monthName(new Date());

  const openPlan = () => {
    setBudget(s?.budget ? String(s.budget) : '');
    setIncome(s?.income ? String(s.income) : '');
    setReminders(s?.reminders ?? true);
    setPlanning(true);
  };

  const savePlan = async () => {
    try {
      await moneyApi.setPlan({
        budget: budget ? Number(budget) : null,
        income: income ? Number(income) : 0,
        reminders,
      });
      setPlanning(false);
      summary.reload();
    } catch (e) {
      say(errorText(e, 'Could not save'));
    }
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      await generateAndShareExpenseReport('filter=month');
    } catch {
      say('Could not make the report. Try again.');
    } finally {
      setExporting(false);
    }
  };

  if (!s) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} title="My money" />
        <Loading />
      </Screen>
    );
  }

  const hasBudget = s.budget !== null;
  const left = s.left ?? 0;
  const over = hasBudget && left < 0;
  // The biggest first, then the ones with a limit, then the usual order.
  const cats = [...s.byCategory].sort(
    (a, b) =>
      b.amount - a.amount || Number(b.limit ?? 0) - Number(a.limit ?? 0),
  );

  return (
    <Screen
      refreshing={summary.refreshing}
      onRefresh={() => {
        summary.reload(true);
        spends.reload();
      }}
      footer={
        <Button
          label="Add personal expense"
          tone="money"
          lift
          onPress={() => nav.navigate('NewSplit', {personal: true})}
        />
      }>
      <Header onBack={() => nav.goBack()} title="My money" />

      <View
        style={{
          paddingVertical: 24,
          paddingHorizontal: 22,
          borderRadius: 32,
          backgroundColor: t.money,
          gap: 16,
        }}>
        <View style={{gap: 2}}>
          <View
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <T v="body" color={t.onMoney}>
              {over
                ? `Over budget in ${month}`
                : hasBudget
                ? `Left for ${month}`
                : `Spent in ${month}`}
            </T>
            {hasBudget ? (
              <Tap
                onPress={openPlan}
                accessibilityLabel={`Budget ${rupees(s.budget!)}. Change`}
                style={{
                  height: 44,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  backgroundColor: t.moneyC,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}>
                <Icon name="edit" size={18} color={t.onMoneyC} />
                <T v="labelSemi" color={t.onMoneyC}>
                  {rupees(s.budget!)}
                </T>
              </Tap>
            ) : null}
          </View>
          <T v="hero" color={t.onMoney} numberOfLines={1} adjustsFontSizeToFit>
            {rupees(hasBudget ? left : s.spent)}
          </T>
        </View>
        {!hasBudget ? (
          <Tap
            onPress={openPlan}
            style={{
              alignSelf: 'flex-start',
              height: 48,
              paddingHorizontal: 20,
              borderRadius: 20,
              backgroundColor: t.moneyC,
              justifyContent: 'center',
            }}>
            <T v="bodyBold" color={t.onMoneyC}>
              Set a budget
            </T>
          </Tap>
        ) : null}
        <View style={{flexDirection: 'row', gap: 4, height: 16}}>
          {s.personal > 0 ? (
            <View
              style={{
                flex: s.personal,
                minWidth: 6,
                borderRadius: 8,
                backgroundColor: t.moneyC,
              }}
            />
          ) : null}
          {s.splitShare > 0 ? (
            <View
              style={{
                flex: s.splitShare,
                minWidth: 6,
                borderRadius: 8,
                backgroundColor: t.brand,
              }}
            />
          ) : null}
          {hasBudget && left > 0 ? (
            <View
              style={{
                flex: left,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: t.moneyC,
              }}
            />
          ) : null}
          {s.spent === 0 && !hasBudget ? (
            <View
              style={{
                flex: 1,
                borderRadius: 8,
                borderWidth: 2,
                borderColor: t.moneyC,
              }}
            />
          ) : null}
        </View>
        <View style={{gap: 6}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 5,
                backgroundColor: t.moneyC,
              }}
            />
            <T v="body" color={t.onMoney} style={{flex: 1}}>
              Spent on yourself
            </T>
            <T v="bodyBold" color={t.onMoney}>
              {rupees(s.personal)}
            </T>
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 5,
                backgroundColor: t.brand,
              }}
            />
            <T v="body" color={t.onMoney} style={{flex: 1}}>
              Your share of splits
            </T>
            <T v="bodyBold" color={t.onMoney}>
              {rupees(s.splitShare)}
            </T>
          </View>
        </View>
      </View>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        fill={t.money}
        ink={t.onMoney}
        options={[
          {key: 'over', label: 'Categories'},
          {key: 'list', label: 'Expenses'},
          {key: 'report', label: 'Reports'},
        ]}
      />

      {tab === 'over' ? (
        <Card>
          {cats.map((category, i) => (
            <CategoryRow
              key={category.categoryId}
              category={category}
              first={!i}
              onPress={() =>
                nav.navigate('MoneyCategory', {
                  categoryId: category.categoryId,
                })
              }
            />
          ))}
        </Card>
      ) : null}

      {tab === 'list' ? (
        <>
          <Card>
            {!spends.data ? <Loading /> : null}
            {spends.data?.expenses.map((x, i) => (
              <SpendRow
                key={`${x.kind}-${x.id}`}
                spend={x}
                first={!i}
                withCategory
                onPress={() =>
                  x.kind === 'personal'
                    ? nav.navigate('EditExpense', {spend: x})
                    : nav.navigate('ExpenseDetail', {splitId: x.id})
                }
              />
            ))}
            {spends.data && spends.data.expenses.length === 0 ? (
              <Empty title="No expenses this month" />
            ) : null}
          </Card>
          <Button
            label="Quick add from text"
            tone="plain"
            height={52}
            icon="sparkle"
            onPress={() => nav.navigate('QuickAddExpense')}
          />
        </>
      ) : null}

      {tab === 'report' ? (
        <View
          style={{
            minHeight: 270,
            borderRadius: 28,
            backgroundColor: t.surface,
            padding: 24,
            justifyContent: 'space-between',
            gap: 16,
          }}>
          <View style={{gap: 6}}>
            <T v="h2">{month} so far</T>
            <T v="body" color={t.muted}>
              {rupees(s.spent)} spent
              {hasBudget ? ` of ${rupees(s.budget!)}` : ''}
              {!s.income
                ? ''
                : s.saved >= 0
                ? `. ${rupees(s.saved)} saved from ${rupees(s.income)} income`
                : `, ${rupees(s.saved)} more than your income`}
              .
            </T>
          </View>
          <View style={{gap: 8}}>
            <Button
              label="Export as PDF"
              tone="owed"
              height={56}
              loading={exporting}
              onPress={exportPdf}
            />
            <Button
              label="Choose dates and filters"
              tone="plain"
              height={52}
              onPress={() => nav.navigate('ExportData')}
            />
          </View>
        </View>
      ) : null}

      <Sheet
        visible={planning}
        onClose={() => setPlanning(false)}
        label="Budget and income">
        <T v="h2">Budget and income</T>
        <View style={{gap: 8}}>
          <T v="labelSemi" color={t.muted}>
            Budget each month
          </T>
          <Field
            accessibilityLabel="Budget each month"
            placeholder="How much you plan to spend"
            keyboardType="decimal-pad"
            maxLength={11}
            value={asMoney(budget)}
            onChangeText={x => setBudget(digits(x))}
          />
          <T v="labelSemi" color={t.muted}>
            Income each month
          </T>
          <Field
            accessibilityLabel="Income each month"
            placeholder="To see what you save"
            keyboardType="decimal-pad"
            maxLength={11}
            value={asMoney(income)}
            onChangeText={x => setIncome(digits(x))}
          />
        </View>
        <View
          style={{
            borderRadius: 24,
            backgroundColor: t.surface2,
            overflow: 'hidden',
          }}>
          <SettingRow
            title="Budget reminders"
            hint="At 80% and when a limit runs out"
            toggle={reminders}
            money
            onPress={() => setReminders(on => !on)}
          />
        </View>
        <Button label="Save" tone="money" onPress={savePlan} />
      </Sheet>
    </Screen>
  );
};

export default Money;
