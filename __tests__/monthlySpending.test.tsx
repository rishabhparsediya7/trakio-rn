import React from 'react';
import {FlatList} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import Money from '../src/screens/money/Money';
import MoneyCategory from '../src/screens/money/MoneyCategory';
import ExportData from '../src/screens/action/exportData';
import {CategoryRow} from '../src/screens/money/parts';
import moneyApi, {Spend} from '../src/services/moneyApi';
import {generateAndShareExpenseReport} from '../src/utils/fileUtil';

const mockNavigate = jest.fn();
let mockParams: object;
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({params: mockParams}),
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('../src/navigators/navigators', () => ({
  useAuthorizeNavigation: () => ({navigate: mockNavigate}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/utils/fileUtil', () => ({
  generateAndShareExpenseReport: jest.fn(),
}));
jest.mock('react-native-modal-datetime-picker', () => 'DatePicker');
jest.mock('../src/services/moneyApi', () => ({
  summary: jest.fn(),
  list: jest.fn(),
  options: jest.fn(),
}));
jest.mock('../src/ui', () => ({
  ...jest.requireActual('../src/ui/format'),
  Header: 'Header',
  categoryIcon: () => 'food',
  Screen: ({children, footer}: any) =>
    require('react').createElement('Screen', null, children, footer),
  Card: 'Card',
  SettingRow: 'SettingRow',
  Field: 'Field',
  Button: 'Button',
  T: 'T',
  SectionLabel: 'SectionLabel',
  Tap: 'Tap',
  Icon: 'Icon',
  Sheet: 'Sheet',
  Segmented: 'Segmented',
  useSnack: () => jest.fn(),
  Loading: 'Loading',
  Empty: 'Empty',
}));
const december = {month: 12, year: 2025};
const january = {month: 1, year: 2026};
const page = (first: number, size: number, count: number) => ({
  expenses: Array.from(
    {length: size},
    (_, i) =>
      ({
        id: String(first + i),
        amount: '1.00',
        kind: 'personal',
        description: 'Tea',
        expenseDate: '2025-12-10',
        categoryId: 1,
        category: 'Food',
        groupName: null,
        paymentMethod: null,
      } as Spend),
  ),
  count,
  total: String(count),
});
let view: ReactTestRenderer;
const render = async (element: React.ReactElement) => {
  await act(async () => {
    view = create(element);
  });
};
const press = async (props: object) => {
  await act(async () => {
    await view.root.findByProps(props).props.onPress();
  });
};
const list = () => view.root.findByType(FlatList).props;
beforeEach(() => {
  mockParams = {};
  jest
    .mocked(moneyApi.summary)
    .mockImplementation(async (month = 1, year = 2026) => ({
      month,
      year,
      isCurrentMonth: month === 1 && year === 2026,
      budget: 200,
      income: 500,
      spent: 100,
      saved: 400,
      left: 100,
      personal: 70,
      splitShare: 30,
      reminders: true,
      recent: [],
      byCategory: [
        {
          categoryId: 1,
          name: 'Food',
          amount: 70,
          limit: 100,
          personal: 70,
          splitShare: 0,
          lastMonth: 10,
          percentage: 70,
        },
      ],
    }));
  jest.mocked(moneyApi.list).mockResolvedValue(page(1, 0, 0));
  jest
    .mocked(moneyApi.options)
    .mockResolvedValue({categories: [], paymentMethods: []});
});
afterEach(() => {
  if (view) {
    act(() => view.unmount());
  }
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

test('crossing January carries the chosen year into categories and PDF export', async () => {
  await render(<Money />);
  expect(
    view.root.findByProps({accessibilityLabel: 'Next month'}).props.disabled,
  ).toBe(true);
  await press({accessibilityLabel: 'Previous month'});
  expect(moneyApi.summary).toHaveBeenLastCalledWith(12, 2025);
  expect(view.root.findByProps({children: 'December 2025'})).toBeTruthy();
  expect(
    view.root.findAllByProps({label: 'Add personal expense'}),
  ).toHaveLength(0);
  view.root.findByType(CategoryRow).props.onPress();
  expect(mockNavigate).toHaveBeenCalledWith('MoneyCategory', {
    categoryId: 1,
    period: december,
  });
  act(() => view.root.findByProps({value: 'over'}).props.onChange('report'));
  await press({label: 'Export as PDF'});
  expect(generateAndShareExpenseReport).toHaveBeenCalledWith(
    'filter=month&month=12&year=2025',
  );
  await press({label: 'Choose dates and filters'});
  expect(mockNavigate).toHaveBeenCalledWith('ExportData', december);
  await press({accessibilityLabel: 'Next month'});
  expect(moneyApi.summary).toHaveBeenLastCalledWith(1, 2026);
  expect(view.root.findByProps({value: 'report'})).toBeTruthy();
});

test('category pages load once, retry the same page and stop at the total', async () => {
  mockParams = {categoryId: 1, period: december};
  const fetchPage = jest.mocked(moneyApi.list);
  fetchPage
    .mockResolvedValueOnce(page(1, 25, 27))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(page(26, 2, 27));
  await render(<MoneyCategory />);
  expect(fetchPage).toHaveBeenCalledWith({
    ...december,
    filter: 'month',
    categoryId: '1',
    page: 1,
    limit: 25,
  });
  expect(view.root.findAllByProps({children: 'Change limit'})).toHaveLength(0);
  await act(async () => {
    list().onEndReached();
    list().onEndReached();
  });
  expect(list().data).toHaveLength(25);
  expect(fetchPage).toHaveBeenCalledTimes(2);
  await press({label: 'Try again'});
  expect(list().data).toHaveLength(27);
  await act(async () => {
    list().onEndReached();
  });
  expect(fetchPage.mock.calls.map(([p]) => p.page)).toEqual([1, 2, 2]);
});

test('pull to refresh discards a delayed older page and changing month resets the list', async () => {
  mockParams = {tab: 'list'};
  let finish!: (x: ReturnType<typeof page>) => void;
  const pending = new Promise<ReturnType<typeof page>>(resolve => {
    finish = resolve;
  });
  jest
    .mocked(moneyApi.list)
    .mockResolvedValueOnce(page(1, 25, 40))
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce(page(99, 1, 1));
  await render(<Money />);
  expect(moneyApi.list).toHaveBeenCalledWith(
    expect.objectContaining({...january, page: 1, limit: 25}),
  );
  act(() => list().onEndReached());
  await act(async () => {
    list().onRefresh();
  });
  await act(async () => {
    finish(page(26, 15, 40));
  });
  expect(list().data).toEqual(page(99, 1, 1).expenses);
  await press({accessibilityLabel: 'Previous month'});
  expect(moneyApi.list).toHaveBeenLastCalledWith(
    expect.objectContaining({...december, page: 1}),
  );
  expect(list().data).toHaveLength(0);
});

test('a slower summary cannot overwrite the next month selection', async () => {
  await render(<Money />);
  const summary = jest.mocked(moneyApi.summary);
  const earlier = await summary(12, 2025);
  let finish!: (value: typeof earlier) => void;
  summary.mockReturnValueOnce(
    new Promise(resolve => {
      finish = resolve;
    }),
  );
  await press({accessibilityLabel: 'Previous month'});
  await press({accessibilityLabel: 'Previous month'});
  await act(async () => {
    finish(earlier);
  });
  expect(view.root.findByProps({children: 'November 2025'})).toBeTruthy();
  view.root.findByType(CategoryRow).props.onPress();
  expect(mockNavigate).toHaveBeenCalledWith('MoneyCategory', {
    categoryId: 1,
    period: {month: 11, year: 2025},
  });
});

test('report preview and download both use the month being browsed', async () => {
  mockParams = december;
  // React Native's built-in URLSearchParams supports append but not set.
  jest.spyOn(URLSearchParams.prototype, 'set').mockImplementation(() => {
    throw new Error('unsupported');
  });
  await render(<ExportData />);
  expect(moneyApi.list).toHaveBeenCalledWith(
    expect.objectContaining({...december, filter: 'month'}),
  );
  await press({label: 'Export as PDF'});
  expect(generateAndShareExpenseReport).toHaveBeenCalledWith(
    'filter=month&month=12&year=2025',
  );
});
