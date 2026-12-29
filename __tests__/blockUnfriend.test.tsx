import React from 'react';
import {Alert} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {
  RelationshipActions,
  useRelationship,
} from '../src/screens/shared/RelationshipActions';
import {PersonSheet} from '../src/screens/shared/PersonSheet';
import BlockedUsers from '../src/screens/profile/BlockedUsers';
import friendsApi, {RelationshipStatus} from '../src/services/friendsApi';
import splitApi from '../src/services/splitApi';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
}));
jest.mock('../src/navigators/navigators', () => ({
  useAuthorizeNavigation: () => ({navigate: mockNavigate, goBack: jest.fn()}),
}));
jest.mock('../src/providers/AuthProvider', () => ({
  useAuth: () => ({user: {userId: 'me'}}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/utils/socket', () => ({on: jest.fn(), off: jest.fn()}));
jest.mock('../src/services/friendsApi', () => ({
  relationship: jest.fn(),
  unfriend: jest.fn(),
  block: jest.fn(),
  unblock: jest.fn(),
  blocked: jest.fn(),
}));
jest.mock('../src/services/splitApi', () => ({
  settle: jest.fn(),
  undoSettle: jest.fn(),
}));
jest.mock('../src/ui', () => ({
  ...jest.requireActual('../src/ui/format'),
  T: 'T',
  Button: 'Button',
  ButtonRow: 'ButtonRow',
  Tap: 'Tap',
  Avatar: 'Avatar',
  Icon: 'Icon',
  IconButton: 'IconButton',
  Sheet: 'Sheet',
  SmallButton: 'SmallButton',
  SlideToConfirm: 'SlideToConfirm',
  Screen: 'Screen',
  Header: 'Header',
  Loading: 'Loading',
  Empty: 'Empty',
  Card: 'Card',
  useSnack: () => jest.fn(),
}));

const eligible: RelationshipStatus = {
  friendId: 'rahul',
  isFriend: true,
  isPlaceholder: false,
  relation: 'friend',
  blockedByMe: false,
  available: true,
  balance: 0,
  parts: [],
  hasOutstandingBalance: false,
  groups: [],
  canUnfriend: true,
  canBlock: true,
};
const changed = jest.fn(),
  openGroup = jest.fn();
const Actions = () => {
  const relationship = useRelationship('rahul');
  return (
    <RelationshipActions
      name="Rahul"
      relationship={relationship}
      onChanged={changed}
      onGroup={openGroup}
    />
  );
};
let view: ReactTestRenderer;
const render = async (el: React.ReactElement) => {
  await act(async () => {
    view = create(el);
  });
};
const press = async (props: object) => {
  await act(async () => {
    await view.root.findByProps(props).props.onPress();
  });
};
const confirm = async () => {
  const calls = jest.mocked(Alert.alert).mock.calls;
  const buttons = calls[calls.length - 1]?.[2];
  await act(async () => {
    if (buttons) await buttons[buttons.length - 1]?.onPress?.();
  });
};
beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  (friendsApi.relationship as jest.Mock).mockResolvedValue(eligible);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('open balances and shared groups stop unfriending but not blocking', async () => {
  (friendsApi.block as jest.Mock).mockResolvedValue({});
  (friendsApi.relationship as jest.Mock).mockResolvedValue({
    ...eligible,
    balance: 800,
    hasOutstandingBalance: true,
    groups: [
      {id: 'goa', name: 'Goa Trip'},
      {id: 'office', name: 'Office'},
    ],
    canUnfriend: false,
  });
  await render(<Actions />);
  expect(view.root.findByProps({label: 'Block'}).props.disabled).toBe(false);
  expect(view.root.findByProps({label: 'Unfriend'}).props.disabled).toBe(true);
  expect(
    view.root.findByProps({
      children: 'Settle your overall balance of ₹800 before unfriending.',
    }),
  ).toBeTruthy();
  await press({accessibilityLabel: 'Open Goa Trip'});
  expect(openGroup).toHaveBeenCalledWith('goa');
  await press({label: 'Block'});
  expect(jest.mocked(Alert.alert).mock.calls[0][1]).toContain(
    'Shared groups, including their group messages, and unsettled balances stay.',
  );
  await confirm();
  expect(friendsApi.block).toHaveBeenCalledWith('rahul');
});

test('people who are not friends see no unfriending steps', async () => {
  (friendsApi.relationship as jest.Mock).mockResolvedValue({
    ...eligible,
    isFriend: false,
    relation: null,
    balance: 800,
    hasOutstandingBalance: true,
    groups: [{id: 'goa', name: 'Goa Trip'}],
    canUnfriend: false,
  });
  await render(<Actions />);
  expect(view.root.findByProps({label: 'Block'}).props.disabled).toBe(false);
  expect(
    view.root.findAllByProps({accessibilityLabel: 'Open Goa Trip'}),
  ).toHaveLength(0);
});

test.each(['Unfriend', 'Block'])(
  'eligible %s is confirmed before changing the relationship',
  async label => {
    const action = label === 'Block' ? friendsApi.block : friendsApi.unfriend;
    (action as jest.Mock).mockResolvedValue({});
    await render(<Actions />);
    expect(view.root.findByProps({label}).props.disabled).toBe(false);
    await press({label});
    expect(action).not.toHaveBeenCalled();
    await confirm();
    expect(action).toHaveBeenCalledWith('rahul');
    expect(changed).toHaveBeenCalled();
  },
);

test('a server conflict reloads eligibility and leaves the action unfinished', async () => {
  (friendsApi.block as jest.Mock).mockRejectedValue({
    response: {
      status: 409,
      data: {message: 'Leave all common active groups first'},
    },
  });
  (friendsApi.relationship as jest.Mock)
    .mockResolvedValueOnce(eligible)
    .mockResolvedValue({
      ...eligible,
      canUnfriend: false,
      canBlock: false,
      groups: [{id: 'new', name: 'New group'}],
    });
  await render(<Actions />);
  await press({label: 'Block'});
  await confirm();
  expect(changed).not.toHaveBeenCalled();
  expect(view.root.findByProps({label: 'Block'}).props.disabled).toBe(true);
});

test('opposite nonzero parts can be cleared when overall balance is even', async () => {
  (splitApi.settle as jest.Mock).mockResolvedValue({batchId: 'payment'});
  (friendsApi.relationship as jest.Mock).mockResolvedValue({
    ...eligible,
    parts: [
      {groupId: 'goa', groupName: 'Goa Trip', amount: 200},
      {groupId: null, groupName: null, amount: -200},
    ],
    groups: [{id: 'goa', name: 'Goa Trip'}],
    canBlock: false,
    canUnfriend: false,
  });
  await render(
    <PersonSheet
      person={{
        id: 'rahul',
        name: 'Rahul',
        isFriend: true,
        relation: 'friend',
        parts: [
          {groupId: 'goa', groupName: 'Goa Trip', amount: 200},
          {groupId: null, groupName: null, amount: -200},
        ],
      }}
      onClose={jest.fn()}
      onChanged={changed}
    />,
  );
  await press({label: 'Clear offsetting balances'});
  expect(splitApi.settle).toHaveBeenCalledWith({friendId: 'rahul'});
});

test('blocked users can be unblocked from Profile', async () => {
  (friendsApi.blocked as jest.Mock)
    .mockResolvedValueOnce([{id: 'rahul', name: 'Rahul', profilePicture: null}])
    .mockResolvedValue([]);
  (friendsApi.unblock as jest.Mock).mockResolvedValue({});
  await render(<BlockedUsers />);
  await press({label: 'Unblock'});
  await confirm();
  expect(friendsApi.unblock).toHaveBeenCalledWith('rahul');
  expect(view.root.findByProps({title: 'No blocked users'})).toBeTruthy();
});
