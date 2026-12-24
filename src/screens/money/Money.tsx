import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useState} from 'react';
import {View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Period} from '../../services/moneyApi';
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
import {CategoryRow, asMoney, digits} from './parts';
import {MonthPicker, monthLabel} from './MonthPicker';
import {SpendingScreen} from './SpendingList';
import {generateAndShareExpenseReport} from '../../utils/fileUtil';

type Tab = 'over' | 'list' | 'report';

/** Keep the chosen tab while moving between calendar months. */
const Money = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const route = useRoute<RouteProp<AuthorizeNavigationStackList, 'Money'>>();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'over');
  const [period, setPeriod] = useState<Period>();
  const [planning, setPlanning] = useState(false);
  const [budget, setBudget] = useState('');
  const [income, setIncome] = useState('');
  const [reminders, setReminders] = useState(true);
  const [exporting, setExporting] = useState(false);

  const summary = useLoad(
    async () => ({
      request: period,
      value: await moneyApi.summary(period?.month, period?.year),
    }),
    [period],
  );
  const s = summary.data?.request === period ? summary.data?.value : undefined;
  const shownPeriod = period ?? s;
  const header = (
    <>
      <Header
        onBack={() => nav.goBack()}
        title="My money"
        right={
          period && !s?.isCurrentMonth ? (
            <Tap
              onPress={() => setPeriod(undefined)}
              style={{height: 48, justifyContent: 'center'}}>
              <T v="labelSemi" color={t.brand}>
                This month
              </T>
            </Tap>
          ) : null
        }
      />
      {shownPeriod && (!s || s.isCurrentMonth !== undefined) && (
        <MonthPicker
          period={shownPeriod}
          current={s?.isCurrentMonth ?? true}
          onChange={setPeriod}
        />
      )}
    </>
  );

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
      if (s) {
        await generateAndShareExpenseReport(
          `filter=month&month=${s.month}&year=${s.year}`,
        );
      }
    } catch {
      say('Could not make the report. Try again.');
    } finally {
      setExporting(false);
    }
  };

  if (!s) {
    return (
      <Screen
        onRefresh={() => summary.reload(true)}
        refreshing={summary.refreshing}>
        {header}
        {summary.error ? <Empty title={summary.error} /> : <Loading />}
      </Screen>
    );
  }

  const selected = {month: s.month, year: s.year};
  const current = s.isCurrentMonth ?? !period;
  const month = monthName(new Date(s.year, s.month - 1, 1));
  const hasBudget = s.budget !== null;
  const left = s.left ?? 0;
  const over = hasBudget && left < 0;
  // The biggest first, then the ones with a limit, then the usual order.
  const cats = [...s.byCategory].sort(
    (a, b) =>
      b.amount - a.amount || Number(b.limit ?? 0) - Number(a.limit ?? 0),
  );

  return (
    <SpendingScreen
      period={selected}
      showList={tab === 'list'}
      refreshing={summary.refreshing}
      onRefresh={() => summary.reload(true)}
      footer={
        current && (
          <Button
            label="Add personal expense"
            tone="money"
            lift
            onPress={() => nav.navigate('NewSplit', {personal: true})}
          />
        )
      }>
      {header}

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
            <T v="body" color={t.onMoney} style={{flexShrink: 1}}>
              {over
                ? `Over budget in ${month}`
                : hasBudget
                ? `Left for ${month}`
                : `Spent in ${month}`}
            </T>
            {hasBudget ? (
              <Tap
                onPress={openPlan}
                disabled={!current}
                accessibilityLabel={`Budget ${rupees(s.budget!)}${
                  current ? '. Change' : ''
                }`}
                style={{
                  height: 44,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  backgroundColor: t.moneyC,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}>
                {current && <Icon name="edit" size={18} color={t.onMoneyC} />}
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
        {!hasBudget && current ? (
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
              historical={!current}
              first={!i}
              onPress={() =>
                nav.navigate('MoneyCategory', {
                  categoryId: category.categoryId,
                  period: selected,
                })
              }
            />
          ))}
        </Card>
      ) : null}

      {tab === 'list' && current ? (
        <Button
          label="Quick add from text"
          tone="plain"
          height={52}
          icon="sparkle"
          onPress={() => nav.navigate('QuickAddExpense')}
        />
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
          <View style={{gap: 8}}>
            <T v="h2">{current ? `${month} so far` : monthLabel(selected)}</T>
            <T v="body" color={t.muted}>
              {rupees(s.spent)} spent
              {hasBudget ? ` of ${rupees(s.budget!)}` : ''}
              {!s.income
                ? ''
                : s.saved >= 0
                ? `. ${rupees(s.saved)} saved from ${rupees(s.income)} income`
                : `, ${rupees(s.saved)} more than your ${rupees(
                    s.income,
                  )} income`}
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
              onPress={() => nav.navigate('ExportData', selected)}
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
    </SpendingScreen>
  );
};

export default Money;
