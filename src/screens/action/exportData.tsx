import {RouteProp, useRoute} from '@react-navigation/native';
import React, {useEffect, useState} from 'react';
import {ScrollView, View} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {useLoad} from '../../hooks/useLoad';
import {AuthorizeNavigationStackList} from '../../navigators/authorizeStack';
import {useAuthorizeNavigation} from '../../navigators/navigators';
import {useTokens} from '../../providers/ThemeContext';
import moneyApi, {Option} from '../../services/moneyApi';
import {
  Button,
  Card,
  Header,
  Loading,
  Screen,
  Segmented,
  SectionLabel,
  T,
  Tap,
  rupees,
  shortDate,
  useSnack,
} from '../../ui';
import {monthLabel} from '../money/MonthPicker';
import {generateAndShareExpenseReport} from '../../utils/fileUtil';

type Range = 'week' | 'month' | 'year' | 'custom';
type Source = 'all' | 'personal' | 'split';

/** The day on the phone's calendar; toISOString would give the UTC one. */
const day = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('-');

/** A PDF of your spending for a period, optionally one category or kind. */
const ExportData = () => {
  const t = useTokens();
  const say = useSnack();
  const nav = useAuthorizeNavigation();
  const {params: period} =
    useRoute<RouteProp<AuthorizeNavigationStackList, 'ExportData'>>();
  const [range, setRange] = useState<Range>('month');
  const [source, setSource] = useState<Source>('all');
  const [cats, setCats] = useState<Option[]>([]);
  const [cat, setCat] = useState<number | null>(null);
  const [from, setFrom] = useState(() =>
    period
      ? new Date(period.year, period.month - 1, 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [to, setTo] = useState(() =>
    period
      ? new Date(
          Math.min(
            Date.now(),
            new Date(period.year, period.month, 0).getTime(),
          ),
        )
      : new Date(),
  );
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    moneyApi
      .options()
      .then(o => setCats(o.categories))
      .catch(() => {});
  }, []);

  // The preview and PDF must always use exactly the same filters.
  const filters = {
    filter: range,
    ...(range === 'month' ? period : {}),
    ...(range === 'custom' ? {startDate: day(from), endDate: day(to)} : {}),
    ...(source !== 'all' ? {source} : {}),
    ...(cat ? {categoryId: String(cat)} : {}),
  };
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) =>
    query.append(key, String(value)),
  );
  const filterQuery = query.toString();
  const preview = useLoad(
    () => moneyApi.list({...filters, limit: 1}),
    [filterQuery],
  );

  const exportPdf = async () => {
    setBusy(true);
    try {
      await generateAndShareExpenseReport(filterQuery);
    } catch {
      say('Could not make the report. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <Button
          label="Export as PDF"
          tone="money"
          lift
          loading={busy}
          onPress={exportPdf}
        />
      }>
      <Header onBack={() => nav.goBack()} title="Report" />

      <SectionLabel>
        {range === 'month' && period ? monthLabel(period) : 'Period'}
      </SectionLabel>
      <Segmented<Range>
        value={range}
        onChange={setRange}
        options={[
          {key: 'week', label: 'Week'},
          {key: 'month', label: 'Month'},
          {key: 'year', label: 'Year'},
          {key: 'custom', label: 'Dates'},
        ]}
      />
      {range === 'custom' ? (
        <View style={{flexDirection: 'row', gap: 8}}>
          {(['from', 'to'] as const).map(k => (
            <View key={k} style={{flex: 1}}>
              <Tap
                onPress={() => setPicking(k)}
                style={{
                  height: 60,
                  borderRadius: 24,
                  backgroundColor: t.surface,
                  paddingHorizontal: 20,
                  justifyContent: 'center',
                }}>
                <T v="label" color={t.muted}>
                  {k === 'from' ? 'From' : 'To'}
                </T>
                <T v="bodySemi">
                  {shortDate((k === 'from' ? from : to).toISOString())}
                </T>
              </Tap>
            </View>
          ))}
        </View>
      ) : null}

      <SectionLabel>What to include</SectionLabel>
      <Segmented<Source>
        value={source}
        onChange={setSource}
        options={[
          {key: 'all', label: 'Everything'},
          {key: 'personal', label: 'Just mine'},
          {key: 'split', label: 'Split shares'},
        ]}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{gap: 6}}>
        <Segmented<string>
          scroll
          value={cat === null ? 'all' : String(cat)}
          onChange={k => setCat(k === 'all' ? null : Number(k))}
          options={[
            {key: 'all', label: 'All categories'},
            ...cats.map(c => ({key: String(c.id), label: c.name})),
          ]}
        />
      </ScrollView>

      <Card padded>
        {preview.data ? (
          <>
            <T v="h1">{rupees(Number(preview.data.total))}</T>
            <T v="body" color={t.muted}>
              {preview.data.count}{' '}
              {preview.data.count === 1 ? 'expense' : 'expenses'} go in this
              report
            </T>
          </>
        ) : (
          <Loading />
        )}
      </Card>

      <DateTimePickerModal
        isVisible={picking !== null}
        mode="date"
        date={picking === 'to' ? to : from}
        maximumDate={new Date()}
        onConfirm={d => {
          if (picking === 'from') {
            setFrom(d);
          } else {
            setTo(d);
          }
          setPicking(null);
        }}
        onCancel={() => setPicking(null)}
      />
    </Screen>
  );
};

export default ExportData;
