import React from 'react';
import {Alert} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import GroupSettings from '../src/screens/groups/GroupSettings';
import Group from '../src/screens/groups/Group';
import Groups from '../src/screens/groups/Groups';
import groupApi from '../src/services/groupApi';
import api from '../src/services/api';

const mockActive = {
  id: 'trip',
  name: 'Trip',
  createdByUser: 'me',
  leftAt: null,
  canLeave: true,
  debts: [],
  members: [],
  paymentsNeeded: {},
  totals: {byCategory: [], perMember: []},
};
const mockLeft = {
  ...mockActive,
  leftAt: '2026-04-15T12:00:00Z',
  canLeave: false,
};
let mockData: unknown;
jest.mock('../src/services/api', () => ({get: jest.fn(), post: jest.fn()}));
jest.mock('../src/hooks/useLoad', () => ({
  useLoad: (_load: unknown, deps?: unknown[]) => ({
    data: deps?.length === 2 ? [] : mockData,
  }),
}));
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({params: {groupId: 'trip'}}),
}));
jest.mock('../src/navigators/navigators', () => ({
  useAuthorizeNavigation: () => ({popToTop: jest.fn()}),
}));
jest.mock('../src/providers/AuthProvider', () => ({
  useAuth: () => ({user: {userId: 'me'}}),
}));
jest.mock('../src/providers/ThemeContext', () => ({useTokens: () => ({})}));
jest.mock('../src/utils/fileUtil', () => ({}));
jest.mock('../src/screens/shared/NewGroupSheet', () => ({
  NewGroupSheet: 'NewGroupSheet',
}));
jest.mock('../src/screens/shared/PersonSheet', () => ({
  PersonSheet: 'PersonSheet',
}));
jest.mock('../src/ui', () => ({
  Header: 'Header',
  Screen: 'Screen',
  Card: 'Card',
  SettingRow: 'SettingRow',
  Button: 'Button',
  ButtonRow: 'ButtonRow',
  Icon: 'Icon',
  T: 'T',
  SectionLabel: 'SectionLabel',
  Tap: 'Tap',
  IconButton: 'IconButton',
  Segmented: 'Segmented',
  SearchField: 'SearchField',
  useSnack: () => jest.fn(),
  groupTypeLabel: () => 'Trip',
  shortDate: () => '15 Apr',
  rupees: String,
}));

let view: ReactTestRenderer;
function render(element: React.ReactElement, data: unknown) {
  mockData = data;
  act(() => {
    view = create(element);
  });
  return view.root;
}
afterEach(() => {
  if (view) {
    act(() => view.unmount());
  }
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('only the Groups list includes former groups', async () => {
  jest
    .mocked(api.get)
    .mockResolvedValue({data: {data: [mockActive, mockLeft]}});
  expect(await groupApi.list()).toEqual([mockActive]);
  expect(await groupApi.list({includeLeft: true})).toHaveLength(2);
  const root = render(<Groups />, [mockLeft]);
  expect(root.findAllByProps({children: 'Read only'})).toHaveLength(1);
});

test('even a settled creator must leave before deleting', () => {
  const root = render(<GroupSettings />, mockActive);
  expect(root.findAllByProps({title: 'Leave group'})).toHaveLength(1);
  expect(root.findAllByProps({title: 'Delete group for me'})).toHaveLength(0);
});

test('a left group has no creation or payment controls, even when empty', () => {
  const root = render(<Group />, mockLeft);
  expect(root.findAllByProps({label: 'Split'})).toHaveLength(0);
  expect(root.findAllByProps({label: 'Settle up'})).toHaveLength(0);
  expect(root.findAllByProps({label: 'Add people'})).toHaveLength(0);
});

test.each([mockActive, mockLeft])('a group has no Chat tab', group => {
  const root = render(<Group />, group);
  const tabs = root.findByProps({value: 'exp'}).props.options;
  expect(tabs.map((o: {key: string}) => o.key)).toEqual(['exp', 'bal', 'tot']);
});

test('former members can export or remove their own history only', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const root = render(<GroupSettings />, mockLeft);
  expect(root.findAllByProps({title: 'Leave group'})).toHaveLength(0);
  expect(root.findAllByProps({title: 'Simplify debts'})).toHaveLength(0);
  expect(root.findAllByProps({title: 'Export expenses'})).toHaveLength(1);
  root.findByProps({title: 'Delete group for me'}).props.onPress();
  expect(api.post).not.toHaveBeenCalled();
  await act(async () => {
    await alert.mock.calls[0][2]?.[1].onPress?.();
  });
  expect(api.post).toHaveBeenCalledWith('/api/group/deleteForMe', {
    groupId: 'trip',
  });
});
