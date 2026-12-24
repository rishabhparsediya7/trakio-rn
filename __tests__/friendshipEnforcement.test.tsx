import React from 'react';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {PeoplePicker} from '../src/screens/split/PeoplePicker';
import Friends from '../src/screens/friends/Friends';
import friendsApi from '../src/services/friendsApi';
import groupApi from '../src/services/groupApi';
import peopleApi from '../src/services/peopleApi';

const mockSnack = jest.fn();

jest.mock('../src/utils/socket', () => ({on: jest.fn(), off: jest.fn()}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('../src/providers/AuthProvider', () => ({
  useAuth: () => ({user: {userId: 'me'}}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/services/friendsApi', () => ({
  getPeople: jest.fn(),
  getRequests: jest.fn(),
  invite: jest.fn(),
  sendRequest: jest.fn(),
  respond: jest.fn(),
}));
jest.mock('../src/services/groupApi', () => ({list: jest.fn()}));
jest.mock('../src/services/peopleApi', () => ({
  search: jest.fn(),
  invite: jest.fn(),
}));
jest.mock('../src/screens/shared/AddFriendSheet', () => ({
  AddFriendSheet: 'AddFriendSheet',
}));
jest.mock('../src/screens/shared/FirstRun', () => ({InviteCard: 'InviteCard'}));
jest.mock('../src/screens/shared/PersonSheet', () => ({
  PersonSheet: 'PersonSheet',
}));
jest.mock('../src/ui', () => ({
  ...jest.requireActual('../src/ui/format'),
  Avatar: 'Avatar',
  Button: 'Button',
  Card: 'Card',
  Cookie: 'Cookie',
  Icon: 'Icon',
  T: 'T',
  Tap: 'Tap',
  Header: 'Header',
  Screen: 'Screen',
  SmallButton: 'SmallButton',
  Sheet: 'Sheet',
  SearchField: 'SearchField',
  SectionLabel: 'SectionLabel',
  Loading: 'Loading',
  Empty: 'Empty',
  Confetti: 'Confetti',
  useSnack: () => mockSnack,
  groupIcon: () => '',
  groupShape: () => '',
}));
const mockPeople = [
  {
    friendId: 'rahul',
    name: 'Rahul',
    isFriend: true,
    relation: 'friend',
    parts: [],
    balance: 0,
  },
  {
    friendId: 'aman',
    name: 'Aman',
    isFriend: false,
    relation: null,
    parts: [{groupId: 'trip', groupName: 'Goa Trip', amount: 500}],
    balance: 500,
  },
  {
    friendId: 'pending',
    name: 'Pending',
    isFriend: false,
    relation: 'sent',
    parts: [],
    balance: 0,
  },
  {
    friendId: 'invited',
    name: 'Invited',
    isFriend: false,
    isPlaceholder: true,
    relation: 'sent',
    parts: [],
    balance: 0,
  },
];
let view: ReactTestRenderer;
const render = async (element: React.ReactElement) => {
  await act(async () => {
    view = create(element);
  });
};
beforeEach(() => {
  (friendsApi.getPeople as jest.Mock).mockResolvedValue({
    people: mockPeople,
    summary: {net: 500, youOwe: 0, youAreOwed: 500},
  });
  (friendsApi.getRequests as jest.Mock).mockResolvedValue({
    received: [],
    sent: [],
  });
  (groupApi.list as jest.Mock).mockResolvedValue([]);
  (peopleApi.search as jest.Mock).mockResolvedValue([]);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
});
const pressRow = async (id: string) => {
  const row = view.root
    .findAllByType('Tap' as any)
    .find(t => t.findAllByProps({id}).length > 0);
  expect(row).toBeTruthy();
  await act(async () => {
    await row!.props.onPress();
  });
};

test('direct picker selects friends and invited contacts, never pending registered requests', async () => {
  const onChange = jest.fn();
  (friendsApi.sendRequest as jest.Mock).mockResolvedValue('sent');
  await render(
    <PeoplePicker selected={[]} onChange={onChange} onGroup={jest.fn()} />,
  );
  await pressRow('rahul');
  expect(onChange.mock.calls[0][0][0].id).toBe('rahul');
  await pressRow('aman');
  expect(friendsApi.sendRequest).toHaveBeenCalledWith('aman');
  await pressRow('pending');
  expect(onChange).toHaveBeenCalledTimes(1);
  await pressRow('invited');
  expect(onChange.mock.calls[1][0][0].id).toBe('invited');
});

test('group member selection remains independent of friendship', async () => {
  const onChange = jest.fn();
  await render(<PeoplePicker selected={[]} onChange={onChange} />);
  await pressRow('aman');
  expect(onChange.mock.calls[0][0][0].id).toBe('aman');
  expect(friendsApi.sendRequest).not.toHaveBeenCalled();
});

test('selecting an unregistered group contact explains that email follows save', async () => {
  const email = 'neha@example.invalid';
  const onChange = jest.fn();
  jest.mocked(peopleApi.invite).mockResolvedValue({
    id: 'neha',
    firstName: 'Neha',
    lastName: '',
    email,
    isPlaceholder: true,
    profilePicture: null,
    isNew: true,
  });
  await render(<PeoplePicker selected={[]} onChange={onChange} />);
  act(() => view.root.findByProps({value: ''}).props.onChangeText(email));
  const action = view.root
    .findAllByType('Tap' as any)
    .find(row =>
      row
        .findAllByType('T' as any)
        .some(label =>
          React.Children.toArray(label.props.children).includes(email),
        ),
    );
  expect(action).toBeDefined();
  await act(async () => action!.props.onPress());
  expect(peopleApi.invite).toHaveBeenCalledWith(email);
  expect(friendsApi.invite).not.toHaveBeenCalled();
  expect(onChange).toHaveBeenCalledWith([
    expect.objectContaining({id: 'neha'}),
  ]);
  expect(mockSnack).toHaveBeenCalledWith(
    'Save your changes to add Neha and send an email.',
  );
});

test('Friends keeps group connections and invites require review before accepting', async () => {
  const review = {
    token: 'review-token',
    balance: -500,
    entries: [
      {
        id: 'bill',
        kind: 'expense',
        description: 'Dinner',
        amount: 1000,
        yourEffect: -500,
        active: true,
      },
    ],
  };
  (friendsApi.getRequests as jest.Mock).mockResolvedValue({
    received: [
      {friendId: 'rishabh', firstName: 'Rishabh', lastName: 'Test', review},
    ],
    sent: [],
  });
  (friendsApi.respond as jest.Mock).mockResolvedValue({});
  await render(<Friends />);
  expect(
    view.root.findByProps({children: 'Group member · Goa Trip'}),
  ).toBeTruthy();
  expect(
    view.root.findAllByProps({children: 'Invited'}).length,
  ).toBeGreaterThan(0);
  expect(friendsApi.respond).not.toHaveBeenCalled();
  await act(async () =>
    view.root.findByProps({label: 'Review'}).props.onPress(),
  );
  expect(
    view.root.findByProps({v: 'h1', children: 'You owe ₹500'}),
  ).toBeTruthy();
  await act(async () =>
    view.root.findByProps({label: 'Accept invitation'}).props.onPress(),
  );
  expect(friendsApi.respond).toHaveBeenCalledWith(
    'rishabh',
    'accept',
    'review-token',
  );
});
