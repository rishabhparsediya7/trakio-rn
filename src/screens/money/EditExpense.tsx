import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useState} from 'react';
import {Alert, TextInput, View} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {errorText} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi from '../../services/moneyApi';
import {font} from '../../theme/type';
import {
  Button,
  Field,
  Header,
  Screen,
  T,
  Tap,
  shortDate,
  toDate,
  useSnack,
} from '../../ui';
import {CategoryButton, useCategory} from '../shared/Category';

/** "1170.00" reads as "1170", and "99.50" as "99.5". */
const plainAmount = (amount: string) => String(Number(amount));

/** Digits and one decimal point, with two places at most. */
const cleanAmount = (text: string) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

const Labelled = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => {
  const t = useTokens();
  return (
    <View style={{gap: 8}}>
      <T v="labelSemi" color={t.muted}>
        {label}
      </T>
      {children}
    </View>
  );
};

/** Fixes the amount, name, category or day of a personal expense. */
const EditExpense = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {spend} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'EditExpense'>>().params;
  const [amount, setAmount] = useState(plainAmount(spend.amount));
  const [note, setNote] = useState(spend.description ?? '');
  const [day, setDay] = useState(toDate(spend.expenseDate));
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const category = useCategory(note);
  const {keep} = category;
  useEffect(() => keep(spend.categoryId), [keep, spend.categoryId]);

  const save = async () => {
    setBusy(true);
    try {
      await moneyApi.update(spend.id, {
        amount: Number(amount),
        description: note.trim() || category.fallbackNote,
        ...category.fields,
        expenseDate: day.toISOString(),
      });
      nav.goBack();
      say('Expense updated');
    } catch (e) {
      say(errorText(e, 'Could not save the expense'));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert(`Delete ${spend.description ?? 'this expense'}?`, undefined, [
      {text: 'Keep', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await moneyApi.remove(spend.id);
            nav.goBack();
          } catch (e) {
            say(errorText(e, 'Could not delete it'));
          }
        },
      },
    ]);

  return (
    <Screen>
      <Header
        onBack={() => nav.goBack()}
        backIcon="close"
        title="Edit expense"
      />
      <View style={{alignItems: 'center', paddingVertical: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <T style={[font.display, {fontSize: 52, lineHeight: 64}]}>₹</T>
          <TextInput
            accessibilityLabel="Amount"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={text => setAmount(cleanAmount(text))}
            maxLength={10}
            selectTextOnFocus
            style={[
              font.display,
              {
                minWidth: 48,
                padding: 0,
                fontSize: 52,
                letterSpacing: -1.5,
                color: t.text,
              },
            ]}
          />
        </View>
        <T v="label" color={t.muted}>
          Tap to change
        </T>
      </View>
      <Labelled label="What was it for?">
        <Field value={note} onChangeText={setNote} maxLength={120} />
      </Labelled>
      <Labelled label="Category">
        <CategoryButton category={category} note={note} money />
      </Labelled>
      <Labelled label="Day">
        <Tap
          onPress={() => setPicking(true)}
          scaleTo={0.98}
          accessibilityLabel={`Day: ${shortDate(day.toISOString())}. Change`}
          style={{
            height: 60,
            paddingHorizontal: 22,
            borderRadius: 24,
            backgroundColor: t.surface2,
            justifyContent: 'center',
          }}>
          <T v="bodySemi">{shortDate(day.toISOString())}</T>
        </Tap>
      </Labelled>
      <View style={{gap: 6, paddingTop: 10}}>
        <Button
          label="Save changes"
          tone="money"
          disabled={!(Number(amount) > 0)}
          loading={busy}
          onPress={save}
        />
        <Tap
          onPress={remove}
          style={{height: 48, alignItems: 'center', justifyContent: 'center'}}>
          <T v="bodySemi" color={t.owe}>
            Delete expense
          </T>
        </Tap>
      </View>
      <DateTimePickerModal
        isVisible={picking}
        mode="date"
        date={day}
        maximumDate={new Date()}
        onConfirm={d => {
          setDay(d);
          setPicking(false);
        }}
        onCancel={() => setPicking(false)}
      />
    </Screen>
  );
};

export default EditExpense;
