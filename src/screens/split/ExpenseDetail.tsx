import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useState} from 'react';
import {Alert, View} from 'react-native';
import {errorText, useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import splitApi, {ExpenseHistory, Split} from '../../services/splitApi';
import {
  Avatar,
  Button,
  ButtonRow,
  Card,
  Cookie,
  Empty,
  Header,
  Icon,
  Loading,
  Screen,
  SettingRow,
  T,
  categoryIcon,
  cookiePath,
  firstName,
  rupees,
  shortDate,
  useSnack,
} from '../../ui';
import {look} from '../shared/look';
import {ReceiptImagePreview} from '../../ui/ReceiptPreview';
import {ExpenseHistorySheet} from './ExpenseHistorySheet';
import {HOW_NAME} from './splitMath';

const TILE = cookiePath(8, 4);

/** One expense, or one payment: who paid, who owes what, and delete. */
const ExpenseDetail = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {user} = useAuth();
  const params =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'ExpenseDetail'>>().params;
  const payment = 'payment' in params ? params.payment : null;
  const splitId = 'splitId' in params ? params.splitId : null;
  const [busy, setBusy] = useState(false);
  const [receiptPreview, setReceiptPreview] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const split = useLoad<{
    live?: Split;
    history?: ExpenseHistory;
  } | null>(async () => {
    if (!splitId) return null;
    try {
      return {live: (await splitApi.getDetails(splitId)).data.data};
    } catch (e: any) {
      if (e?.response?.status !== 404) throw e;
      return {history: await splitApi.history(splitId)};
    }
  }, [splitId]);
  const you = (id: string | null | undefined, name?: string | null) =>
    id === user.userId ? 'You' : firstName(name ?? 'Someone');

  const confirmDelete = (
    title: string,
    body: string,
    run: () => Promise<unknown>,
    done: string,
  ) =>
    Alert.alert(title, body, [
      {text: 'Keep', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await run();
            nav.goBack();
            say(done);
          } catch (e: any) {
            if (e?.response?.status === 409) {
              split.reload();
            }
            say(errorText(e, 'Could not delete it'));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  if (payment) {
    const payer = you(payment.paidBy, payment.paidByName);
    const payee =
      payment.paidTo === user.userId
        ? 'you'
        : firstName(payment.paidToName ?? '');
    return (
      <Screen gap={16}>
        <Header onBack={() => nav.goBack()} />
        <View style={{alignItems: 'center', gap: 6}}>
          <Cookie path={TILE} size={92} fill={t.surface2}>
            <Icon name="pay" size={38} color={t.text} />
          </Cookie>
          <T v="h2" style={{paddingTop: 8}}>
            Payment
          </T>
          <T v="hero">{rupees(payment.amount)}</T>
        </View>
        <View
          style={{
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderRadius: 28,
            backgroundColor: t.surface2,
            gap: 3,
          }}>
          <T v="bodySemi">{`${payer} paid ${payee}`}</T>
          <T v="label" color={t.muted}>
            {shortDate(payment.date)}, {payment.groupName ?? 'Just you two'}
            {payment.description ? `, “${payment.description}”` : ''}
          </T>
        </View>
        {payment.canUndo &&
        (payment.paidBy === user.userId || payment.paidTo === user.userId) ? (
          <Button
            label="Delete payment"
            tone="danger"
            loading={busy}
            onPress={() =>
              confirmDelete(
                'Delete this payment?',
                'Balances go back to what they were before it. Payments made in the same settle-up are removed too.',
                () => splitApi.undoSettle(payment.batchId!),
                'Payment deleted',
              )
            }
          />
        ) : null}
      </Screen>
    );
  }

  const live = split.data?.live;
  const history = split.data?.history;
  const s = live ?? history?.expense;
  if (!s || split.error) {
    return (
      <Screen>
        <Header onBack={() => nav.goBack()} />
        {split.error ? (
          <Empty title="This split is gone" hint={split.error} />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const count = history?.totalVersions ?? live?.historyCount ?? 0;
  const latest = history?.history[0];
  const editor = latest?.performedBy;
  const actor = editor ? you(editor.id, editor.name) : 'Someone';
  const mineShare =
    s.participants.find(p => p.userId === user.userId)?.amountOwed ?? 0;
  const effect =
    Math.round(
      ((s.paidBy === user.userId ? s.totalAmount : 0) - mineShare) * 100,
    ) / 100;
  const L = look(t, history ? 0 : effect);
  const payerName = you(s.paidBy, s.paidByName);
  const how = HOW_NAME[s.splitType as keyof typeof HOW_NAME] ?? 'by amounts';

  const rowText = (p: (typeof s.participants)[number]) => {
    if (
      live?.provisionalContacts?.some(
        c => c.userId === p.userId && c.status === 'declined',
      )
    )
      return `${firstName(p.name)}’s recorded share`;
    if (history || p.userId === s.paidBy) {
      return p.userId === user.userId
        ? 'Your share'
        : `${firstName(p.name)}’s share`;
    }
    const who =
      p.userId === user.userId ? 'You owe' : `${firstName(p.name)} owes`;
    return `${who} ${
      s.paidBy === user.userId ? 'you' : firstName(s.paidByName)
    }`;
  };

  return (
    <Screen
      gap={16}
      refreshing={split.refreshing}
      onRefresh={() => split.reload(true)}>
      <Header onBack={() => nav.goBack()} />
      <View style={{alignItems: 'center', gap: 6}}>
        <Cookie path={TILE} size={92} fill={L.fill}>
          <Icon name={categoryIcon(s.category)} size={38} color={L.ink} />
        </Cookie>
        <T v="h2" style={{paddingTop: 8, textAlign: 'center'}}>
          {s.description}
        </T>
        <T v="hero">{rupees(s.totalAmount)}</T>
        <T v="bodySemi" color={L.tone}>
          {history && latest
            ? history.removed
              ? `${actor} removed you on ${shortDate(latest.createdAt)}`
              : history.isDeleted
              ? `${actor} deleted this split on ${shortDate(latest.createdAt)}`
              : 'Read-only history'
            : live?.provisionalContacts?.some(p => p.status === 'declined')
            ? 'Includes declined shares'
            : effect > 0
            ? `You lent ${rupees(effect)}`
            : effect < 0
            ? `You borrowed ${rupees(effect)}`
            : 'You are not involved'}
        </T>
      </View>
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 16,
          borderRadius: 28,
          backgroundColor: t.surface2,
          gap: 3,
        }}>
        <T v="bodySemi">{`${payerName} paid, split ${how}`}</T>
        <T v="label" color={t.muted}>
          {shortDate(s.expenseDate)}
          {live
            ? `, ${live.groupName ?? 'Just you two'}`
            : history?.removed
            ? ' · Before removal'
            : ' · Last visible version'}
          {s.category ? `, ${s.category}` : ''}
        </T>
      </View>
      {live?.receipt ? (
        <Card padded>
          <SettingRow
            title="Receipt"
            hint={
              live.receipt.type === 'application/pdf' ? 'PDF document' : 'Photo'
            }
            onPress={() => setReceiptPreview(true)}
          />
        </Card>
      ) : null}
      <ReceiptImagePreview
        visible={receiptPreview}
        uri={live?.receipt?.url ?? ''}
        type={live?.receipt?.type ?? ''}
        onError={() => say('Could not open PDF')}
        onClose={() => setReceiptPreview(false)}
      />
      {live?.provisionalContacts?.length ? (
        <T v="label" color={t.muted}>
          {live.provisionalContacts.some(p => p.status === 'pending')
            ? 'Invited contacts have to accept their previous expenses after joining. '
            : ''}
          {live.provisionalContacts.some(p => p.status === 'declined')
            ? 'Declined shares are kept in history.'
            : ' '}
        </T>
      ) : null}
      <Card style={{paddingHorizontal: 18}}>
        {s.participants.map((p, i) => (
          <View
            key={p.userId}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              height: 68,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: t.line,
            }}>
            <Avatar
              id={p.userId}
              name={p.name}
              photo={p.profilePicture}
              size={44}
              fill={t.surface2}
              ink={t.text}
              textSize={14}
            />
            <T v="body" style={{flex: 1}} numberOfLines={1}>
              {rowText(p)}
            </T>
            <T v="bodyBold">{rupees(p.amountOwed)}</T>
          </View>
        ))}
      </Card>
      <T v="label" color={t.muted} style={{textAlign: 'center'}}>
        Added by {you(s.createdBy, s.createdByName)} on {shortDate(s.createdAt)}
      </T>
      {count > 1 ? (
        <Card>
          <SettingRow
            title="Expense history"
            hint={
              history
                ? `${count} versions`
                : count === 2
                ? 'Edited once'
                : `Edited ${count - 1} times`
            }
            onPress={() => setShowHistory(true)}
          />
        </Card>
      ) : null}
      {showHistory && count > 1 ? (
        <ExpenseHistorySheet
          id={s.id}
          initial={history}
          onClose={() => setShowHistory(false)}
        />
      ) : null}
      {live?.canEdit ? (
        <ButtonRow>
          <Button
            label="Edit"
            tone="tonal"
            height={56}
            onPress={() => nav.replace('NewSplit', {editId: s.id})}
          />
          <Button
            label="Delete expense"
            tone="danger"
            height={56}
            loading={busy}
            onPress={() =>
              confirmDelete(
                `Delete ${s.description}?`,
                'Everyone’s balance changes back. Payments already made stay.',
                () => splitApi.delete(s.id, live.version),
                `${s.description} deleted`,
              )
            }
          />
        </ButtonRow>
      ) : null}
    </Screen>
  );
};

export default ExpenseDetail;
