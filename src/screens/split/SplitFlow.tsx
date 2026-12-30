import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useMemo, useState} from 'react';
import {BackHandler, ScrollView, TextInput, View} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {errorText} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useAuth} from '../../providers/AuthProvider';
import {useTokens} from '../../providers/ThemeContext';
import friendsApi from '../../services/friendsApi';
import groupApi, {GroupListItem} from '../../services/groupApi';
import moneyApi from '../../services/moneyApi';
import splitApi, {SplitType} from '../../services/splitApi';
import {pickPdf, PickedFile} from '../../services/nativeMedia';
import {MediaPickerSheet} from '../../ui/MediaPickerSheet';
import {ReceiptImagePreview} from '../../ui/ReceiptPreview';
import {discardReceiptCopy} from '../../services/receiptCache';
import {font, type} from '../../theme/type';
import {
  Avatar,
  Button,
  ButtonRow,
  Card,
  Header,
  Icon,
  IconButton,
  Screen,
  Segmented,
  SectionLabel,
  T,
  Tap,
  firstName,
  rupees,
  shortDate,
  toDate,
  useSnack,
} from '../../ui';
import {CategoryButton, useCategory} from '../shared/Category';
import {PeoplePicker, PickPerson} from './PeoplePicker';
import {
  HOW_NAME,
  Method,
  calc,
  startValues,
  toPaise,
  typeKey,
} from './splitMath';

type Step = 'entry' | 'picker' | 'how';
type When = 'today' | 'yesterday' | 'pick';

const METHODS: {key: Method; label: string}[] = [
  {key: 'equal', label: 'Equally'},
  {key: 'exact', label: 'Amounts'},
  {key: 'percent', label: 'Percent'},
  {key: 'shares', label: 'Shares'},
  {key: 'adjust', label: 'Extras'},
];

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];

const fmtPaise = (paise: number) => rupees(paise / 100);

const amountText = (amt: string) => {
  const [whole, dec] = amt.split('.');
  return (
    rupees(Number(whole || 0)).replace(/\.\d+$/, '') +
    (dec !== undefined ? `.${dec}` : '')
  );
};

const dateFor = (when: When, picked: Date) => {
  if (when === 'pick') {
    return picked;
  }
  const d = new Date();
  if (when === 'yesterday') {
    d.setDate(d.getDate() - 1);
  }
  return d;
};

/**
 * A new split: the amount first on a keypad, then who it's with, then how
 * it's split, who paid, the category and the day. Also edits a split
 * (editId) and adds a personal expense (personal).
 */
const SplitFlow = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {user} = useAuth();
  const params =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'NewSplit'>>().params ??
    {};
  const personal = !!params.personal;
  const me = user.userId;

  const [step, setStep] = useState<Step>('entry');
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState(params.note ?? '');
  const category = useCategory(note, params.kind);
  const [when, setWhen] = useState<When>('today');
  const [picked, setPicked] = useState(new Date());
  const [picking, setPicking] = useState(false);
  const [group, setGroup] = useState<GroupListItem | null>(null);
  const [people, setPeople] = useState<PickPerson[]>([]);
  const [payer, setPayer] = useState(me);
  const [method, setMethod] = useState<Method>('equal');
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [receiptPicker, setReceiptPicker] = useState(false);
  const [receipt, setReceipt] = useState<PickedFile | null>(null);
  const [existingReceipt, setExistingReceipt] = useState<{
    url: string;
    type: string;
  } | null>(null);
  const [receiptPreview, setReceiptPreview] = useState(false);
  // The editor owns the picked PDF until upload, replacement or dismissal.
  useEffect(() => {
    if (receipt?.type !== 'application/pdf') return;
    return () => {
      discardReceiptCopy(receipt.uri);
    };
  }, [receipt]);
  const [version, setVersion] = useState<number>();

  // Start from a group, from people, or from the split being edited.
  useEffect(() => {
    if (params.groupId) {
      groupApi
        .list()
        .then(list => setGroup(list.find(g => g.id === params.groupId) ?? null))
        .catch(() => {});
    }
    if (params.friendIds?.length) {
      friendsApi
        .getPeople()
        .then(({people: list}) =>
          setPeople(
            list
              .filter(
                p =>
                  params.friendIds!.includes(p.friendId) &&
                  (p.isFriend || (p.isPlaceholder && p.relation === 'sent')),
              )
              .map(p => ({
                id: p.friendId,
                name: p.name,
                photo: p.image,
                isPlaceholder: p.isPlaceholder,
                relation: p.relation,
              })),
          ),
        )
        .catch(() => {});
    }
    if (params.editId) {
      splitApi
        .getDetails(params.editId)
        .then(async res => {
          const s = res.data.data;
          if (!s.canEdit) {
            nav.goBack();
            say('This split is read-only');
            return;
          }
          setExistingReceipt(s.receipt);
          setAmt(String(s.totalAmount));
          setNote(s.description);
          category.keep(s.categoryId);
          setWhen('pick');
          setPicked(toDate(s.expenseDate));
          setPayer(s.paidBy);
          const m =
            (s.splitType as Method) in HOW_NAME
              ? (s.splitType as Method)
              : 'exact';
          setMethod(m);
          // Who shared the cost; the payer may have paid without a share.
          const sharing = new Set(s.participants.map(p => p.userId));
          if (s.groupId) {
            const list = await groupApi.list();
            setGroup(list.find(x => x.id === s.groupId) ?? null);
            if (m === 'equal' && list.length) {
              const g = list.find(x => x.id === s.groupId);
              setIncluded(
                Object.fromEntries(
                  (g?.members ?? []).map(x => [x.id, sharing.has(x.id)]),
                ),
              );
            }
          } else {
            const others = s.participants
              .filter(p => p.userId !== me)
              .map(p => ({
                id: p.userId,
                name: p.name,
                photo: p.profilePicture,
              }));
            if (s.paidBy !== me && !sharing.has(s.paidBy)) {
              others.push({id: s.paidBy, name: s.paidByName, photo: null});
            }
            setPeople(others);
            if (m === 'equal') {
              setIncluded(
                Object.fromEntries(
                  [me, ...others.map(o => o.id)].map(id => [
                    id,
                    sharing.has(id),
                  ]),
                ),
              );
            }
          }
          setVersion(s.version);
          setValues(
            m === 'equal'
              ? {}
              : Object.fromEntries(
                  s.participants.map(p => [
                    p.userId,
                    String(m === 'exact' ? p.amountOwed : p.value ?? 0),
                  ]),
                ),
          );
        })
        .catch(e => say(errorText(e, 'Could not open this split')));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back steps through the flow before leaving it.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step !== 'entry') {
        setStep('entry');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const total = toPaise(amt);
  const ids = useMemo(
    () =>
      group ? group.members.map(m => m.id) : [me, ...people.map(p => p.id)],
    [group, people, me],
  );
  const nameOf = (id: string) => {
    if (id === me) {
      return 'You';
    }
    return (
      group?.members.find(m => m.id === id)?.name ??
      people.find(p => p.id === id)?.name ??
      'Someone'
    );
  };
  const photoOf = (id: string) =>
    group?.members.find(m => m.id === id)?.profilePicture ??
    people.find(p => p.id === id)?.photo;

  const c = calc(method, total, ids, values, included, fmtPaise);
  const others = people.length > 0 || !!group;
  const whoPaid = ids.includes(payer) ? payer : me;
  const mine = c.shares[me] ?? 0;
  const delta = whoPaid === me ? total - mine : -mine;
  const anyoneElse = ids.some(id => id !== whoPaid && (c.shares[id] ?? 0) > 0);
  const ok = total > 0 && c.adds && anyoneElse && (!params.editId || !!version);

  const result = personal
    ? total > 0
      ? 'Only for you'
      : ''
    : !others
    ? 'Add a group or people'
    : total === 0
    ? ''
    : !c.adds
    ? c.msg
    : delta > 0
    ? `You get back ${fmtPaise(delta)}`
    : delta < 0
    ? `You owe ${firstName(nameOf(whoPaid))} ${fmtPaise(delta)}`
    : 'Doesn’t change your balance';
  const resultColor =
    personal || !c.adds
      ? t.muted
      : delta > 0
      ? t.owed
      : delta < 0
      ? t.owe
      : t.muted;

  const withTitle = group
    ? group.name
    : people.length
    ? people.map(p => firstName(p.name)).join(', ')
    : 'Who’s in?';
  const withSub = group
    ? `${group.memberCount} people`
    : people.length
    ? `You and ${people.length} ${people.length === 1 ? 'other' : 'others'}`
    : 'Search a group or people';

  const pickMethod = (m: Method) => {
    setMethod(m);
    setValues(startValues(m, total, ids));
  };

  const saveSplit = async () => {
    if (!ok) {
      return;
    }
    setBusy(true);
    const list =
      method === 'equal'
        ? ids.filter(id => included[id] !== false)
        : ids.filter(id => method === 'adjust' || toPaise(values[id]) > 0);
    const body = {
      description: note.trim() || category.fallbackNote,
      totalAmount: total / 100,
      ...category.fields,
      expenseDate: dateFor(when, picked).toISOString(),
      paidBy: whoPaid,
      splitType: method as SplitType,
      participants: list.map(id =>
        method === 'equal'
          ? {userId: id}
          : {userId: id, value: parseFloat(values[id] ?? '0') || 0},
      ),
    };
    try {
      if (params.editId) {
        if (!version) {
          return;
        }
        await splitApi.update(params.editId, {...body, version});
        if (receipt) await splitApi.uploadReceipt(params.editId, receipt);
        nav.goBack();
        say('Split updated');
      } else {
        const res = await splitApi.create({...body, groupId: group?.id});
        const id = res.data?.data?.id;
        if (id && receipt) {
          try {
            await splitApi.uploadReceipt(id, receipt);
          } catch {
            say('Split saved, but the receipt could not be uploaded');
            nav.replace('ExpenseDetail', {splitId: id});
            return;
          }
        }
        nav.goBack();
        say(
          result || 'Split added',
          id
            ? () =>
                splitApi
                  .delete(id, res.data.data.version)
                  .catch(e => say(errorText(e, 'Could not undo this split')))
            : undefined,
        );
      }
    } catch (e: any) {
      if (params.editId && e?.response?.status === 409) {
        nav.replace('ExpenseDetail', {splitId: params.editId});
      }
      say(errorText(e, 'Could not save the split'));
    } finally {
      setBusy(false);
    }
  };

  const savePersonal = async () => {
    if (total <= 0) {
      return;
    }
    setBusy(true);
    try {
      const res = await moneyApi.add({
        amount: total / 100,
        description: note.trim() || category.fallbackNote,
        ...category.fields,
        expenseDate: dateFor(when, picked).toISOString(),
      });
      const id = res.data?.data?.[0]?.id;
      nav.goBack();
      say(
        `Added ${fmtPaise(total)}`,
        id ? () => moneyApi.remove(id).catch(() => {}) : undefined,
      );
    } catch (e) {
      say(errorText(e, 'Could not add the expense'));
    } finally {
      setBusy(false);
    }
  };

  const whenOptions: {key: When; label: string}[] = [
    {key: 'today', label: 'Today'},
    {key: 'yesterday', label: 'Yesterday'},
    {
      key: 'pick',
      label: when === 'pick' ? shortDate(picked.toISOString()) : 'Pick a day',
    },
  ];

  const datePicker = (
    <DateTimePickerModal
      isVisible={picking}
      mode="date"
      date={picked}
      maximumDate={new Date()}
      onConfirm={d => {
        setPicked(d);
        setWhen('pick');
        setPicking(false);
      }}
      onCancel={() => setPicking(false)}
    />
  );

  const details = (
    <>
      <SectionLabel>Details</SectionLabel>
      <CategoryButton category={category} note={note} />
      <Segmented<When>
        value={when}
        onChange={k => (k === 'pick' ? setPicking(true) : setWhen(k))}
        options={whenOptions}
      />
    </>
  );

  // ---- Who's in --------------------------------------------------------
  if (step === 'picker') {
    const n = group ? group.memberCount - 1 : people.length;
    return (
      <Screen
        footer={
          <Button
            label={
              group
                ? `Split in ${group.name}`
                : n
                ? `Split with ${n} ${n === 1 ? 'person' : 'people'}`
                : 'Pick someone'
            }
            disabled={!others}
            onPress={() => setStep('entry')}
            lift
          />
        }>
        <Header onBack={() => setStep('entry')} title="Split with" />
        <PeoplePicker
          selected={people}
          onChange={list => {
            setPeople(list);
            setIncluded({});
            setValues({});
            setMethod('equal');
            setPayer(me);
          }}
          group={group}
          onGroup={g => {
            setGroup(g);
            setIncluded({});
            setValues({});
            setMethod('equal');
            setPayer(me);
          }}
        />
      </Screen>
    );
  }

  // ---- How it's split ---------------------------------------------------
  if (step === 'how') {
    const pre = method === 'exact' ? '₹' : method === 'adjust' ? '+₹' : '';
    const post = method === 'percent' ? '%' : '';
    return (
      <Screen
        gap={12}
        footer={
          <View style={{alignItems: 'center', gap: 8}}>
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 16,
                backgroundColor: t.surface,
              }}>
              <T v="labelSemi" color={c.adds ? t.muted : t.owe}>
                {c.msg}
              </T>
            </View>
            <View style={{alignSelf: 'stretch'}}>
              <Button
                label={params.editId ? 'Save changes' : 'Split it'}
                disabled={!ok}
                loading={busy}
                onPress={saveSplit}
                lift
              />
            </View>
          </View>
        }>
        <Header
          onBack={() => setStep('entry')}
          title={note.trim() || 'New split'}
          sub={withTitle}
          right={<T v="h2">{fmtPaise(total)}</T>}
        />

        <SectionLabel>Who paid</SectionLabel>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{gap: 6}}>
          {ids.map(id => {
            const on = id === whoPaid;
            return (
              <Tap
                key={id}
                onPress={() => setPayer(id)}
                accessibilityState={{selected: on}}
                accessibilityLabel={`${nameOf(id)} paid`}
                style={{
                  width: 83,
                  height: 92,
                  borderRadius: on ? 28 : 18,
                  backgroundColor: on ? t.brand : t.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                }}>
                <Avatar
                  id={id}
                  name={nameOf(id) === 'You' ? user.name || 'You' : nameOf(id)}
                  photo={photoOf(id)}
                  size={46}
                  fill={on ? t.onBrand : t.surface2}
                  ink={on ? t.brand : t.text}
                  textSize={14}
                />
                <T
                  v="labelSemi"
                  color={on ? t.onBrand : t.text}
                  numberOfLines={1}>
                  {firstName(nameOf(id))}
                </T>
              </Tap>
            );
          })}
        </ScrollView>

        <SectionLabel>How to split</SectionLabel>
        <Segmented<Method>
          value={method}
          onChange={pickMethod}
          options={METHODS}
        />

        <Card style={{paddingHorizontal: 16}}>
          {ids.map((id, i) => {
            const on = method !== 'equal' || included[id] !== false;
            return (
              <View
                key={id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  height: 72,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.line,
                }}>
                <Avatar
                  id={id}
                  name={nameOf(id) === 'You' ? user.name || 'You' : nameOf(id)}
                  photo={photoOf(id)}
                  size={44}
                  fill={on ? t.brandC : t.surface2}
                  ink={on ? t.onBrandC : t.muted}
                  textSize={14}
                />
                <View style={{flex: 1, minWidth: 0}}>
                  <T v="bodySemi" numberOfLines={1}>
                    {nameOf(id)}
                  </T>
                  <T v="label" color={on ? t.text : t.muted}>
                    {fmtPaise(c.shares[id] ?? 0)}
                  </T>
                </View>
                {method === 'equal' ? (
                  <Tap
                    accessibilityRole="checkbox"
                    accessibilityState={{checked: on}}
                    accessibilityLabel={nameOf(id)}
                    onPress={() => setIncluded(x => ({...x, [id]: !on}))}
                    style={{
                      width: 48,
                      height: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 11,
                        borderWidth: 2,
                        borderColor: on ? t.brand : t.muted,
                        backgroundColor: on ? t.brand : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      {on ? (
                        <Icon
                          name="check"
                          size={16}
                          color={t.onBrand}
                          weight={2.6}
                        />
                      ) : null}
                    </View>
                  </Tap>
                ) : method === 'shares' ? (
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <IconButton
                      icon="minus"
                      size={46}
                      label={`Fewer shares for ${nameOf(id)}`}
                      onPress={() =>
                        setValues(v => ({
                          ...v,
                          [id]: String(
                            Math.max(0, (Number(v[id] ?? 1) || 0) - 1),
                          ),
                        }))
                      }
                    />
                    <T v="title" style={{width: 36, textAlign: 'center'}}>
                      {values[id] ?? '1'}
                    </T>
                    <IconButton
                      icon="plus"
                      tone="tonal"
                      size={46}
                      label={`More shares for ${nameOf(id)}`}
                      onPress={() =>
                        setValues(v => ({
                          ...v,
                          [id]: String((Number(v[id] ?? 1) || 0) + 1),
                        }))
                      }
                    />
                  </View>
                ) : (
                  <View
                    style={{
                      width: 118,
                      height: 50,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      backgroundColor: t.surface2,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 2,
                    }}>
                    <T v="bodySemi">{pre}</T>
                    <TextInput
                      accessibilityLabel={`${nameOf(id)}’s ${
                        method === 'percent' ? 'percent' : 'amount'
                      }`}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={t.muted}
                      value={values[id] ?? ''}
                      onChangeText={text =>
                        setValues(v => ({
                          ...v,
                          [id]: text.replace(/[^\d.]/g, ''),
                        }))
                      }
                      style={[
                        type.bodySemi,
                        {
                          flex: 1,
                          color: t.text,
                          textAlign: 'right',
                          padding: 0,
                        },
                      ]}
                    />
                    <T v="bodySemi">{post}</T>
                  </View>
                )}
              </View>
            );
          })}
        </Card>

        {details}
        {datePicker}
      </Screen>
    );
  }

  // ---- The amount ---------------------------------------------------------
  const quickOk = personal ? total > 0 : ok && others;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        paddingTop: 16,
        paddingHorizontal: 20,
        paddingBottom: 22,
        gap: 10,
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 48,
        }}>
        <IconButton icon="close" label="Close" onPress={() => nav.goBack()} />
        <TextInput
          accessibilityLabel="What was it for?"
          placeholder="What was it for?"
          placeholderTextColor={t.muted}
          value={note}
          onChangeText={setNote}
          style={[
            type.body,
            {
              flex: 1,
              marginHorizontal: 12,
              height: 48,
              paddingHorizontal: 18,
              borderRadius: 24,
              backgroundColor: t.surface2,
              color: t.text,
              textAlign: 'center',
            },
          ]}
        />
        {!personal ? (
          <Tap
            accessibilityLabel={
              receipt || existingReceipt ? 'View receipt' : 'Add receipt'
            }
            onPress={() => {
              const selected = receipt
                ? {uri: receipt.uri, type: receipt.type}
                : existingReceipt
                ? {uri: existingReceipt.url, type: existingReceipt.type}
                : null;
              if (!selected) {
                setReceiptPicker(true);
                return;
              }
              setReceiptPreview(true);
            }}
            style={{
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Icon
              name={receipt || existingReceipt ? 'file' : 'attachment'}
              size={23}
              color={t.text}
            />
          </Tap>
        ) : (
          <View style={{width: 48}} />
        )}
      </View>

      <View
        style={{
          alignItems: 'center',
          gap: 4,
          paddingTop: 10,
          paddingBottom: 4,
        }}>
        <T
          accessibilityLabel={`Amount ${amountText(amt)}`}
          style={[
            font.display,
            {
              fontSize: amountText(amt).length > 9 ? 40 : 64,
              lineHeight: amountText(amt).length > 9 ? 46 : 68,
              letterSpacing: -2,
              color: amt ? t.text : t.muted,
            },
          ]}>
          {amountText(amt)}
        </T>
        <T v="bodySemi" color={resultColor} style={{minHeight: 24}}>
          {result}
        </T>
      </View>

      <CategoryButton category={category} note={note} money={personal} />

      {personal ? (
        <Segmented<When>
          value={when}
          onChange={k => (k === 'pick' ? setPicking(true) : setWhen(k))}
          options={whenOptions}
          fill={t.money}
          ink={t.onMoney}
        />
      ) : (
        <Tap
          onPress={() => setStep('picker')}
          accessibilityLabel={`${withTitle}. ${withSub}`}
          style={{
            height: 76,
            paddingLeft: 16,
            paddingRight: 18,
            borderRadius: 28,
            backgroundColor: t.surface,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}>
          {!others ? (
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 18,
                backgroundColor: t.brandC,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="search" size={22} color={t.onBrandC} />
            </View>
          ) : (
            <View style={{flexDirection: 'row'}}>
              {ids.slice(0, 4).map((id, i) => (
                <View key={id} style={{marginLeft: i ? -8 : 0}}>
                  <Avatar
                    id={id}
                    name={
                      nameOf(id) === 'You' ? user.name || 'You' : nameOf(id)
                    }
                    photo={photoOf(id)}
                    size={44}
                    fill={t.brandC}
                    ink={t.onBrandC}
                    ring={t.surface}
                    textSize={14}
                  />
                </View>
              ))}
            </View>
          )}
          <View style={{flex: 1, minWidth: 0}}>
            <T v="bodySemi" numberOfLines={1}>
              {withTitle}
            </T>
            <T v="label" color={t.muted}>
              {withSub}
            </T>
          </View>
          <Icon name="chevron" size={20} color={t.muted} />
        </Tap>
      )}

      <View style={{flex: 1, minHeight: 8}} />
      <View style={{gap: 6, flexShrink: 0}}>
        {[0, 1, 2, 3].map(row => (
          <View key={row} style={{height: 56, flexDirection: 'row', gap: 6}}>
            {KEYS.slice(row * 3, row * 3 + 3).map(k => (
              <Tap
                key={k}
                accessibilityLabel={
                  k === 'del' ? 'Delete' : k === '.' ? 'Decimal point' : k
                }
                onPress={() => setAmt(a => typeKey(a, k))}
                onLongPress={k === 'del' ? () => setAmt('') : undefined}
                scaleTo={0.92}
                style={{
                  flex: 1,
                  borderRadius: 22,
                  backgroundColor:
                    k === 'del' || k === '.' ? 'transparent' : t.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {k === 'del' ? (
                  <Icon name="back" size={24} color={t.text} />
                ) : (
                  <T style={[font.displaySemi, {fontSize: 24, lineHeight: 30}]}>
                    {k}
                  </T>
                )}
              </Tap>
            ))}
          </View>
        ))}
      </View>

      <ButtonRow style={{flexShrink: 0}}>
        {!personal ? (
          <Button
            label="Choose how"
            tone="tonal"
            disabled={!others || total <= 0}
            onPress={() => setStep('how')}
          />
        ) : null}
        <Button
          label={
            personal
              ? 'Add expense'
              : params.editId
              ? 'Save changes'
              : method === 'equal'
              ? 'Split equally'
              : 'Split it'
          }
          tone={personal ? 'money' : 'brand'}
          disabled={!quickOk}
          loading={busy}
          onPress={personal ? savePersonal : saveSplit}
        />
      </ButtonRow>
      <ReceiptImagePreview
        visible={receiptPreview}
        uri={receipt?.uri ?? existingReceipt?.url ?? ''}
        type={receipt?.type ?? existingReceipt?.type ?? ''}
        onError={() => say('Could not open PDF')}
        onClose={() => setReceiptPreview(false)}
        onReplace={() => {
          setReceiptPreview(false);
          setReceiptPicker(true);
        }}
      />
      <MediaPickerSheet
        visible={receiptPicker}
        onClose={() => setReceiptPicker(false)}
        title="Add receipt"
        onPhoto={asset => {
          if (asset.uri)
            setReceipt({
              uri: asset.uri,
              name: asset.fileName || 'receipt.jpg',
              type: asset.type || 'image/jpeg',
            });
        }}
        onPdf={() => {
          pickPdf()
            .then(file => {
              if (file) setReceipt(file);
            })
            .catch(e => say(errorText(e, 'Could not choose a PDF')));
        }}
      />
      {datePicker}
    </View>
  );
};

export default SplitFlow;
