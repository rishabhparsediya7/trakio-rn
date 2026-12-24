import React from 'react';
import {View} from 'react-native';
import {useLoad} from '../../hooks/useLoad';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import splitApi, {ExpenseHistory, HistoryEntry} from '../../services/splitApi';
import {
  Button,
  Loading,
  Sheet,
  T,
  firstName,
  rupees,
  shortDate,
  toDate,
} from '../../ui';
import {HOW_NAME, Method} from './splitMath';

const labels: Record<string, string> = {
  totalAmount: 'Total',
  description: 'Description',
  category: 'Category',
  expenseDate: 'Date',
  paidBy: 'Paid by',
  splitType: 'Split method',
};
const verbs = {
  created: 'created the split',
  updated: 'edited the split',
  deleted: 'deleted the split',
  removed: 'removed you',
  joined: 'edited the split',
  baseline: '',
};

function describe(change: HistoryEntry['changes'][number], me: string) {
  const {field, before, after, userId, name} = change;
  const who = userId === me ? 'You' : name ?? 'Someone';
  const whose = userId === me ? 'Your' : `${who}’s`;
  if (field === 'share') {
    if (before === null) {
      return {
        label: userId === me ? 'You were added' : `${who} was added`,
        value: after,
      };
    }
    if (after === null) {
      return {
        label: userId === me ? 'You were removed' : `${who} was removed`,
        value: `Was ${before}`,
      };
    }
    return {label: `${whose} share`, value: `${before} → ${after}`};
  }
  const format = (value: string | null) => {
    if (value === null) return '—';
    if (field === 'splitType') return HOW_NAME[value as Method] ?? value;
    if (field === 'expenseDate') return shortDate(value + 'T12:00:00');
    if (field === 'percent') return value + '%';
    if (field === 'adjust') return rupees(Number(value), {sign: true});
    return value;
  };
  const label =
    labels[field] ??
    `${whose} ${
      field === 'adjust'
        ? 'extra'
        : field === 'percent'
        ? 'percentage'
        : 'shares'
    }`;
  return {label, value: `${format(before)} → ${format(after)}`};
}

function HistoryItem({entry}: {entry: HistoryEntry}) {
  const {user} = useAuth();
  const t = useTokens();
  const actor =
    entry.performedBy?.id === user.userId
      ? 'You'
      : firstName(entry.performedBy?.name ?? 'Someone');
  const time = toDate(entry.createdAt);
  const stamp = time.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const title =
    entry.action === 'baseline'
      ? 'History tracking started'
      : `${actor} ${verbs[entry.action]}`;
  return (
    <View style={{flexDirection: 'row', gap: 12}}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          marginTop: 6,
          backgroundColor:
            entry.action === 'removed' || entry.action === 'deleted'
              ? t.owe
              : t.brand,
        }}
      />
      <View style={{flex: 1, gap: 6}}>
        <T v="bodySemi">{title}</T>
        <T v="label" color={t.muted}>
          {shortDate(entry.createdAt)} · {stamp}
        </T>
        {entry.action === 'joined' && (
          <T v="label" color={t.muted}>
            {entry.version === 1
              ? 'First version visible to you'
              : 'Your history resumes here'}
          </T>
        )}
        {entry.changes.map((change, i) => {
          const {label, value} = describe(change, user.userId);
          return (
            <View key={i} style={{gap: 2, paddingTop: 4}}>
              <T v="label" color={t.muted}>
                {label}
              </T>
              <T v="body">{value}</T>
            </View>
          );
        })}
        {entry.changes.length === 0 && (
          <T v="body">
            {entry.action === 'removed'
              ? 'Your share was cleared.'
              : `${entry.description} · ${rupees(entry.totalAmount)}`}
          </T>
        )}
        {entry.changes.length === 0 && entry.yourShare > 0 && (
          <T v="body">{`Your share was ${rupees(entry.yourShare)}`}</T>
        )}
      </View>
    </View>
  );
}

/** Mount on demand. Removed/deleted detail screens already have their timeline. */
export const ExpenseHistorySheet = ({
  id,
  initial,
  onClose,
}: {
  id: string;
  initial?: ExpenseHistory;
  onClose: () => void;
}) => {
  const {data, error, reload} = useLoad(
    async () => initial ?? splitApi.history(id),
    [id, initial],
  );
  return (
    <Sheet visible onClose={onClose} label="Expense history">
      <T v="h2">Expense history</T>
      {error ? (
        <Button
          label="Retry loading history"
          onPress={() => reload()}
          tone="plain"
        />
      ) : data ? (
        data.history.map(entry => (
          <HistoryItem key={entry.version} entry={entry} />
        ))
      ) : (
        <Loading />
      )}
    </Sheet>
  );
};
