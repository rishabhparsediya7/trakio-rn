import {useFocusEffect} from '@react-navigation/native';
import React, {useCallback, useRef, useState} from 'react';
import {FlatList, View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Period, Spend} from '../../services/moneyApi';
import {Button, Empty, Loading, Screen, T} from '../../ui';
import {monthLabel} from './MonthPicker';
import {SpendRow} from './parts';

const PAGE_SIZE = 25;
const keyOf = (item: Spend) => `${item.kind}-${item.id}`;

/** A refresh or a focus change invalidates any older page still on the wire. */
function useSpendingPages({year, month}: Period, categoryId?: number) {
  const [items, setItems] = useState<Spend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const next = useRef<number | null>(null);

  const load = useCallback(
    async (page: number) => {
      const id = ++request.current;
      next.current = null;
      setLoading(true);
      setError(null);
      try {
        const {expenses, count} = await moneyApi.list({
          filter: 'month',
          month,
          year,
          categoryId: categoryId?.toString(),
          page,
          limit: PAGE_SIZE,
        });
        if (request.current !== id) {
          return;
        }
        setItems(previous => {
          if (page === 1) {
            return expenses;
          }
          const seen = new Set(previous.map(keyOf));
          return previous.concat(expenses.filter(row => !seen.has(keyOf(row))));
        });
        next.current =
          expenses.length > 0 && page * PAGE_SIZE < count ? page + 1 : null;
      } catch (e) {
        if (request.current !== id) {
          return;
        }
        next.current = page;
        setError(errorText(e, 'Could not load expenses.'));
      } finally {
        if (request.current === id) {
          setLoading(false);
        }
      }
    },
    [month, year, categoryId],
  );

  const refresh = useCallback(() => load(1), [load]);
  useFocusEffect(
    useCallback(() => {
      refresh();
      return () => {
        request.current++;
        next.current = null;
      };
    }, [refresh]),
  );

  const more = () => {
    if (next.current !== null) {
      load(next.current);
    }
  };
  return {items, loading, error, refresh, more};
}

type Props = {
  period: Period;
  categoryId?: number;
  children: React.ReactNode;
  onRefresh: () => void;
  refreshing: boolean;
  hasFooter?: boolean;
};

/** One scroll surface for the summary and virtualized rows, including long months. */
const SpendingList = ({
  period,
  categoryId,
  children,
  onRefresh,
  refreshing,
  hasFooter,
}: Props) => {
  const t = useTokens();
  const nav = useAuthorizeNavigation();
  const {items, loading, error, refresh, more} = useSpendingPages(
    period,
    categoryId,
  );
  return (
    <FlatList
      data={items}
      keyExtractor={keyOf}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingTop: 16,
        paddingBottom: hasFooter ? 128 : 32,
      }}
      refreshing={refreshing}
      onRefresh={() => {
        onRefresh();
        refresh();
      }}
      onEndReached={error ? undefined : more}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        <View style={{gap: 14, marginBottom: 14}}>{children}</View>
      }
      renderItem={({item, index}) => (
        <View
          style={{
            backgroundColor: t.surface,
            overflow: 'hidden',
            borderTopLeftRadius: index === 0 ? 28 : 0,
            borderTopRightRadius: index === 0 ? 28 : 0,
            borderBottomLeftRadius: index === items.length - 1 ? 28 : 0,
            borderBottomRightRadius: index === items.length - 1 ? 28 : 0,
          }}>
          <SpendRow
            spend={item}
            first={index === 0}
            withCategory={categoryId === undefined}
            onPress={() =>
              item.kind === 'personal'
                ? nav.navigate('EditExpense', {spend: item})
                : nav.navigate('ExpenseDetail', {splitId: item.id})
            }
          />
        </View>
      )}
      ListEmptyComponent={
        !loading && !error ? (
          <Empty title={`No expenses in ${monthLabel(period)}`} />
        ) : null
      }
      ListFooterComponent={
        loading ? (
          <Loading />
        ) : error ? (
          <View style={{paddingTop: 16, gap: 8}}>
            <T v="body" color={t.muted}>
              {error}
            </T>
            <Button label="Try again" onPress={more} tone="plain" />
          </View>
        ) : null
      }
    />
  );
};

export const SpendingScreen = ({
  showList = true,
  footer,
  ...props
}: Omit<Props, 'hasFooter'> & {
  showList?: boolean;
  footer?: React.ReactNode;
}) => {
  if (!showList) {
    return (
      <Screen
        footer={footer}
        refreshing={props.refreshing}
        onRefresh={props.onRefresh}>
        {props.children}
      </Screen>
    );
  }
  const {month, year} = props.period;
  return (
    <Screen
      scroll={false}
      contentStyle={{paddingTop: 0, paddingBottom: 0}}
      footer={footer}>
      <SpendingList
        key={`${year}-${month}-${props.categoryId}`}
        {...props}
        hasFooter={!!footer}
      />
    </Screen>
  );
};
