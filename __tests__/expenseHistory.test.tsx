import React from 'react';
import {Alert} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import ExpenseDetail from '../src/screens/split/ExpenseDetail';
import splitApi from '../src/services/splitApi';

jest.mock('react-native-blob-util', () => ({}));
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({params: {splitId: 'dinner'}}),
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('../src/navigators/navigators', () => ({
  useAuthorizeNavigation: () => ({goBack: jest.fn()}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/providers/AuthProvider', () => ({
  useAuth: () => ({user: {userId: 'rahul'}}),
}));
jest.mock('../src/services/splitApi', () => ({
  getDetails: jest.fn(),
  history: jest.fn(),
  delete: jest.fn(),
}));
jest.mock('../src/ui', () => ({
  ...jest.requireActual('../src/ui/format'),
  categoryIcon: () => 'food',
  cookiePath: () => '',
  Avatar: 'Avatar',
  Button: 'Button',
  ButtonRow: 'ButtonRow',
  Card: 'Card',
  Cookie: 'Cookie',
  Empty: 'Empty',
  Header: 'Header',
  Icon: 'Icon',
  Loading: 'Loading',
  Screen: 'Screen',
  SettingRow: 'SettingRow',
  Sheet: 'Sheet',
  T: 'T',
  useSnack: () => jest.fn(),
}));

const createdAt = '2026-04-18T08:00:00Z';
const expense = {
  id: 'dinner',
  description: 'Dinner',
  totalAmount: 1200,
  splitType: 'equal',
  expenseDate: createdAt,
  createdAt,
  paidBy: 'rishabh',
  paidByName: 'Rishabh',
  createdBy: 'rishabh',
  createdByName: 'Rishabh',
  participants: [
    {userId: 'rahul', name: 'Rahul', amountOwed: 600},
    {userId: 'rishabh', name: 'Rishabh', amountOwed: 600},
  ],
};
const created = {
  version: 1,
  createdAt,
  performedBy: {id: 'rishabh', name: 'Rishabh'},
  description: 'Dinner',
  totalAmount: 1000,
  yourShare: 500,
  action: 'created',
  changes: [],
};
const edited = {
  ...created,
  version: 2,
  totalAmount: 1200,
  yourShare: 600,
  action: 'updated',
  changes: [{field: 'share', userId: 'rahul', before: '₹500', after: '₹600'}],
};
const live = (historyCount: number) => ({
  data: {
    data: {...expense, version: historyCount, historyCount, canEdit: true},
  },
});
let view: ReactTestRenderer;
const render = async () => {
  await act(async () => {
    view = create(<ExpenseDetail />);
  });
};
const press = async (props: object) => {
  await act(async () => {
    await view.root.findByProps(props).props.onPress();
  });
};
afterEach(() => {
  act(() => view.unmount());
  jest.restoreAllMocks();
  jest.resetAllMocks();
});

it('keeps a new split free of history controls and requests', async () => {
  (splitApi.getDetails as jest.Mock).mockResolvedValue(live(1));
  await render();
  expect(view.root.findAllByProps({title: 'Expense history'})).toHaveLength(0);
  expect(splitApi.history).not.toHaveBeenCalled();
});

it('loads an edited split on demand and shows the change to my share', async () => {
  (splitApi.getDetails as jest.Mock).mockResolvedValue(live(2));
  (splitApi.history as jest.Mock).mockResolvedValue({
    history: [edited, created],
  });
  await render();
  expect(splitApi.history).not.toHaveBeenCalled();
  await press({title: 'Expense history', hint: 'Edited once'});
  expect(splitApi.history).toHaveBeenCalledWith('dinner');
  expect(
    view.root.findByProps({children: 'Rishabh edited the split'}),
  ).toBeTruthy();
  expect(view.root.findByProps({children: '₹500 → ₹600'})).toBeTruthy();
  expect(view.root.findByProps({children: 'Your share was ₹500'})).toBeTruthy();
});

it('labels migrated expenses and gaps without guessing earlier edits', async () => {
  (splitApi.getDetails as jest.Mock).mockResolvedValue(live(3));
  (splitApi.history as jest.Mock).mockResolvedValue({
    history: [
      {...edited, version: 3, action: 'joined', changes: []},
      {...created, version: 2, action: 'removed', yourShare: 0},
      {...created, performedBy: null, action: 'baseline'},
    ],
  });
  await render();
  await press({title: 'Expense history'});
  expect(
    view.root.findByProps({children: 'History tracking started'}),
  ).toBeTruthy();
  expect(
    view.root.findByProps({children: 'Your history resumes here'}),
  ).toBeTruthy();
  expect(view.root.findAllByProps({children: '₹500 → ₹600'})).toHaveLength(0);
});

it.each(['removed', 'deleted'])(
  'shows a read-only %s split and reuses the visible history',
  async action => {
    (splitApi.getDetails as jest.Mock).mockRejectedValue({
      response: {status: 404},
    });
    (splitApi.history as jest.Mock).mockResolvedValue({
      expense,
      removed: action === 'removed',
      isDeleted: action === 'deleted',
      totalVersions: 3,
      history: [
        {...edited, action, version: 3, yourShare: 0, changes: []},
        edited,
        created,
      ],
    });
    await render();
    expect(view.root.findAllByProps({label: 'Edit'})).toHaveLength(0);
    expect(view.root.findAllByProps({label: 'Delete expense'})).toHaveLength(0);
    expect(view.root.findAllByProps({children: 'Your share'})).toHaveLength(1);
    await press({title: 'Expense history'});
    expect(
      view.root.findByProps({
        children:
          action === 'removed'
            ? 'Rishabh removed you'
            : 'Rishabh deleted the split',
      }),
    ).toBeTruthy();
    expect(splitApi.history).toHaveBeenCalledTimes(1);
  },
);

it('does not treat an authorization error as a deleted split', async () => {
  (splitApi.getDetails as jest.Mock).mockRejectedValue({
    response: {status: 403},
  });
  await render();
  expect(splitApi.history).not.toHaveBeenCalled();
});

it('deletes only the displayed version and refreshes after a conflict', async () => {
  (splitApi.getDetails as jest.Mock)
    .mockResolvedValueOnce(live(2))
    .mockResolvedValueOnce(live(3));
  (splitApi.delete as jest.Mock).mockRejectedValue({response: {status: 409}});
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render();
  await press({label: 'Delete expense'});
  const confirm = alert.mock.calls[0][2]!.find(b => b.style === 'destructive')!;
  await act(async () => {
    await confirm.onPress!();
  });
  expect(splitApi.delete).toHaveBeenCalledWith('dinner', 2);
  expect(view.root.findByProps({hint: 'Edited 2 times'})).toBeTruthy();
});
