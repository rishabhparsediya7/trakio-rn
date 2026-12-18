import React, {useState} from 'react';
import {TextInput, View} from 'react-native';
import {errorText} from '../../hooks/useLoad';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Draft} from '../../services/moneyApi';
import {type} from '../../theme/type';
import {
  Button,
  Card,
  Header,
  Icon,
  IconButton,
  Screen,
  SectionLabel,
  T,
  Tap,
  categoryIcon,
  rupees,
  shortDate,
  useSnack,
} from '../../ui';
import {CategorySheet, useCategories} from '../shared/Category';

type Line = Draft & {categoryPicked?: boolean};

const count = (n: number) => `${n} ${n === 1 ? 'expense' : 'expenses'}`;

/** Turns "swiggy 320 yesterday, petrol 500" into expenses to check and add. */
const QuickAddExpense = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const all = useCategories();
  const [text, setText] = useState('');
  const [lines, setLines] = useState<Line[] | null>(null);
  const [choosing, setChoosing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const read = async () => {
    setBusy(true);
    try {
      setLines(await moneyApi.parseText(text));
    } catch (e) {
      say(errorText(e, 'Could not read that. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    setBusy(true);
    try {
      await moneyApi.add(...lines!);
      nav.goBack();
      say(`Added ${count(lines!.length)}`);
    } catch (e) {
      say(errorText(e, 'Could not add them'));
    } finally {
      setBusy(false);
    }
  };

  const change = (index: number, changes: Partial<Line>) =>
    setLines(
      list =>
        list?.map((line, i) => (i === index ? {...line, ...changes} : line)) ??
        null,
    );

  return (
    <Screen
      footer={
        lines?.length ? (
          <Button
            label={`Add ${count(lines.length)}`}
            tone="money"
            lift
            loading={busy}
            onPress={add}
          />
        ) : (
          <Button
            label="Find expenses"
            tone="money"
            lift
            disabled={!text.trim()}
            loading={busy}
            onPress={read}
          />
        )
      }>
      <Header onBack={() => nav.goBack()} title="Quick add" />
      <TextInput
        accessibilityLabel="Your expenses"
        placeholder="swiggy 320 yesterday, petrol 500, netflix 199"
        placeholderTextColor={t.muted}
        multiline
        value={text}
        onChangeText={value => {
          setText(value);
          setLines(null);
        }}
        style={[
          type.body,
          {
            minHeight: 112,
            paddingHorizontal: 20,
            paddingVertical: 18,
            borderRadius: 28,
            backgroundColor: t.surface2,
            color: t.text,
            textAlignVertical: 'top',
          },
        ]}
      />
      {!lines ? (
        <T v="label" color={t.muted} style={{paddingHorizontal: 4}}>
          Write each one with its amount, separated by commas or on new lines.
        </T>
      ) : !lines.length ? (
        <T v="label" color={t.muted} style={{paddingHorizontal: 4}}>
          No expenses found. Each one needs an amount, like “tea 20”.
        </T>
      ) : (
        <>
          <SectionLabel>{`Found ${count(lines.length)}`}</SectionLabel>
          <Card>
            {lines.map((line, i) => {
              const category = all.find(c => c.id === line.category);
              const icon = categoryIcon(category?.name);
              return (
                <View
                  key={i}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 18,
                    gap: 10,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: t.line,
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}>
                    <View style={{flex: 1, minWidth: 0}}>
                      <T v="bodySemi" numberOfLines={1}>
                        {line.description}
                      </T>
                      <T v="label" color={t.muted}>
                        {shortDate(line.expenseDate)}
                      </T>
                    </View>
                    <T v="title">{rupees(line.amount)}</T>
                    <IconButton
                      icon="close"
                      tone="ghost"
                      size={40}
                      label={`Leave out ${line.description}`}
                      onPress={() =>
                        setLines(lines.filter((_, at) => at !== i))
                      }
                    />
                  </View>
                  <Tap
                    onPress={() => setChoosing(i)}
                    accessibilityLabel={`Category for ${line.description}: ${
                      category?.name ?? 'Others'
                    }. Change`}
                    style={{
                      alignSelf: 'flex-start',
                      height: 44,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      backgroundColor: t.moneyC,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}>
                    <Icon name={icon} size={18} color={t.onMoneyC} />
                    <T v="labelSemi" color={t.onMoneyC}>
                      {category?.name ?? 'Others'}
                    </T>
                    {!line.categoryPicked && icon !== 'other' ? (
                      <Icon name="sparkle" size={15} color={t.onMoneyC} />
                    ) : null}
                    <Icon name="down" size={15} color={t.onMoneyC} />
                  </Tap>
                </View>
              );
            })}
          </Card>
        </>
      )}
      <CategorySheet
        visible={choosing !== null}
        onClose={() => setChoosing(null)}
        all={all}
        value={choosing === null ? null : lines?.[choosing]?.category}
        money
        onPick={option => {
          change(choosing!, {category: option.id, categoryPicked: true});
          setChoosing(null);
        }}
      />
    </Screen>
  );
};

export default QuickAddExpense;
