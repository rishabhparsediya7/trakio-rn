import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useState} from 'react';
import {Alert, View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Spend} from '../../services/moneyApi';
import {
  Button,
  Card,
  Empty,
  Field,
  Icon,
  categoryIcon,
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
  shortDate,
  useSnack,
} from '../../ui';
import {generateAndShareExpenseReport} from '../../utils/fileUtil';

type Tab = 'over' | 'list' | 'report';

/** A box in the category grid. */
const Box = ({
  name,
  amount,
  grow,
  big,
}: {
  name: string;
  amount: number;
  grow: number;
  big?: boolean;
}) => {
  const t = useTokens();
  return (
    <View
      style={{
        flex: grow,
        minHeight: big ? 84 : 46,
        borderRadius: big ? 28 : 20,
        backgroundColor: t.moneyC,
        paddingHorizontal: 16,
        paddingVertical: big ? 16 : 0,
        justifyContent: big ? 'space-between' : 'center',
        flexDirection: big ? 'column' : 'row',
        alignItems: big ? 'stretch' : 'center',
      }}>
      <T
        v="bodySemi"
        color={t.onMoneyC}
        numberOfLines={big ? 2 : 1}
        style={big ? undefined : {flex: 1}}>
        {name}
      </T>
      {/* An amount never breaks across lines; in a narrow tile it shrinks. */}
      <T
        v={big ? 'title' : 'bodyBold'}
        color={t.onMoneyC}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}>
        {rupees(amount)}
      </T>
    </View>
  );
};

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
  const [exporting, setExporting] = useState(false);

  const summary = useLoad(() => moneyApi.summary());
  const spends = useLoad(() => moneyApi.list({filter: 'month', limit: 100}));

  const s = summary.data;
  const month = monthName(new Date());

  const openPlan = () => {
    setBudget(s?.budget ? String(s.budget) : '');
    setIncome(s?.income ? String(s.income) : '');
    setPlanning(true);
  };

  const savePlan = async () => {
    try {
      await moneyApi.setPlan({
        budget: budget ? Number(budget) : null,
        income: income ? Number(income) : 0,
      });
      setPlanning(false);
      summary.reload();
    } catch (e) {
      say(errorText(e, 'Could not save'));
    }
  };

  const removeSpend = (item: Spend) =>
    Alert.alert(`Delete ${item.description ?? 'this expense'}?`, undefined, [
      {text: 'Keep', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await moneyApi.remove(item.id);
            summary.reload();
            spends.reload();
          } catch (e) {
            say(errorText(e, 'Could not delete it'));
          }
        },
      },
    ]);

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
  const cats = s.byCategory
    .filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const [a, c, f, e] = cats;
  // Columns follow the amounts, but neither gets narrower than 40% of the
  // row, so names and amounts still fit next to one big category.
  const leftWeight = (a?.amount ?? 0) + (e?.amount ?? 0);
  const rightWeight = (c?.amount ?? 0) + (f?.amount ?? 0);
  const leftShare = c
    ? Math.min(0.6, Math.max(0.4, leftWeight / (leftWeight + rightWeight)))
    : 1;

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
        <View>
          <T v="body" color={t.onMoney}>
            {hasBudget ? `Left for ${month}` : `Spent in ${month}`}
          </T>
          <T v="hero" color={t.onMoney}>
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
          {hasBudget ? (
            <View
              style={{
                flex: Math.max(1, left),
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

      <Card>
        <SettingRow
          title={hasBudget ? `Budget ${rupees(s.budget!)}` : 'Set a budget'}
          hint={
            s.income
              ? `Income ${rupees(s.income)}, saved ${rupees(s.saved)} so far`
              : 'Add your income to see what you save'
          }
          onPress={openPlan}
        />
      </Card>

      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        fill={t.money}
        ink={t.onMoney}
        options={[
          {key: 'over', label: 'Overview'},
          {key: 'list', label: 'Expenses'},
          {key: 'report', label: 'Reports'},
        ]}
      />

      {tab === 'over' ? (
        cats.length ? (
          <View style={{flexDirection: 'row', gap: 8, height: 270}}>
            <View style={{flex: leftShare, gap: 8}}>
              {a ? (
                <Box name={a.name} amount={a.amount} grow={a.amount} big />
              ) : null}
              {e ? (
                <Box name={e.name} amount={e.amount} grow={e.amount} />
              ) : null}
            </View>
            {c ? (
              <View style={{flex: 1 - leftShare, gap: 8}}>
                <Box name={c.name} amount={c.amount} grow={c.amount} big />
                {f ? (
                  <Box name={f.name} amount={f.amount} grow={f.amount} big />
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={{gap: 10}}>
            <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
              {s.byCategory.slice(0, 4).map(c0 => (
                <View
                  key={c0.categoryId}
                  style={{
                    width: '48.5%',
                    height: 104,
                    padding: 16,
                    borderRadius: 28,
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: t.moneyC,
                    justifyContent: 'space-between',
                  }}>
                  <Icon
                    name={categoryIcon(c0.name)}
                    color={t.muted}
                    size={22}
                  />
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}>
                    <T
                      v="bodySemi"
                      color={t.muted}
                      numberOfLines={1}
                      style={{flex: 1}}>
                      {c0.name}
                    </T>
                    <T v="bodySemi" color={t.muted}>
                      ₹0
                    </T>
                  </View>
                </View>
              ))}
            </View>
            <T v="label" color={t.muted} style={{textAlign: 'center'}}>
              Add what you spend on yourself, or split a bill. Your share counts
              here too.
            </T>
          </View>
        )
      ) : null}

      {tab === 'list' ? (
        <>
          <Card style={{paddingHorizontal: 20}}>
            {!spends.data ? <Loading /> : null}
            {spends.data?.expenses.map((x, i) => (
              <Tap
                key={`${x.kind}-${x.id}`}
                scaleTo={0.98}
                onLongPress={() => x.kind === 'personal' && removeSpend(x)}
                onPress={() =>
                  x.kind === 'personal'
                    ? removeSpend(x)
                    : nav.navigate('ExpenseDetail', {splitId: x.id})
                }
                style={{
                  height: 64,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.line,
                }}>
                <View style={{flex: 1, minWidth: 0}}>
                  <T v="bodySemi" numberOfLines={1}>
                    {x.description || x.category || 'Expense'}
                  </T>
                  <T v="label" color={t.muted} numberOfLines={1}>
                    {x.kind === 'split'
                      ? `Your share${x.groupName ? `, ${x.groupName}` : ''}`
                      : x.category ?? 'Uncategorised'}{' '}
                    · {shortDate(x.expenseDate)}
                  </T>
                </View>
                <T v="bodyBold">{rupees(Number(x.amount))}</T>
              </Tap>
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
              {s.income ? `, from ${rupees(s.income)} income` : ''}.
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
        <T v="h2">{month}</T>
        <View style={{gap: 8}}>
          <T v="labelSemi" color={t.muted}>
            Budget
          </T>
          <Field
            placeholder="How much you plan to spend"
            keyboardType="decimal-pad"
            value={budget}
            onChangeText={x => setBudget(x.replace(/[^\d.]/g, ''))}
          />
          <T v="labelSemi" color={t.muted}>
            Income
          </T>
          <Field
            placeholder="What comes in this month"
            keyboardType="decimal-pad"
            value={income}
            onChangeText={x => setIncome(x.replace(/[^\d.]/g, ''))}
          />
        </View>
        <Button label="Save" tone="money" onPress={savePlan} />
      </Sheet>
    </Screen>
  );
};

export default Money;
