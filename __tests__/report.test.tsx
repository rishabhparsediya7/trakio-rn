import React from 'react';
import {Keyboard, Linking} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {REPORT_EMAIL} from '../src/constants/legal';
import GroupChat from '../src/screens/groups/GroupChat';
import {Bubble} from '../src/screens/chat/friendChat/Bubble';
import {PersonSheet} from '../src/screens/shared/PersonSheet';
import {ReportSheet} from '../src/screens/shared/ReportSheet';
import friendsApi from '../src/services/friendsApi';
import groupApi from '../src/services/groupApi';

jest.mock('../src/features/chat/api/voiceNotes', () => ({
  loadVoiceNote: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) =>
    require('react').useEffect(effect, [effect]),
  useRoute: () => ({params: {}}),
}));
jest.mock('../src/navigators/navigators', () => ({
  useAuthorizeNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
}));
jest.mock('../src/providers/AuthProvider', () => ({
  useAuth: () => ({user: {userId: 'me'}}),
}));
jest.mock('../src/providers/ThemeContext', () => ({
  useTokens: () => ({}),
  useTheme: () => ({theme: 'light'}),
}));
jest.mock('../src/utils/socket', () => ({
  on: jest.fn(),
  off: jest.fn(),
  emit: jest.fn(),
}));
jest.mock('../src/hooks/useViewingChat', () => ({useViewingChat: jest.fn()}));
jest.mock('../src/services/friendsApi', () => ({relationship: jest.fn()}));
jest.mock('../src/services/splitApi', () => ({}));
jest.mock('../src/services/groupApi', () => ({getGroupMessages: jest.fn()}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MCIcon');
jest.mock('@organisms/Header', () => 'OldHeader');
jest.mock('@atoms/AppText', () => 'AppText');
jest.mock('@organisms/premiumGate/PremiumGate', () => 'PremiumGate');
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
  useSnack: () => jest.fn(),
}));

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
const shown = () => JSON.stringify(view.toJSON());
let openURL: jest.SpyInstance;
beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

const person = {id: 'rahul', name: 'Rahul & Co?'};
const message = {
  text: 'Nasty & rude #1\nसाला 😀',
  sentAt: '2026-12-28T10:00:00.000Z',
  reference: 'nonce-1',
};
const sentMail = () => {
  const url: string = openURL.mock.calls[0][0];
  expect(url.startsWith(`mailto:${REPORT_EMAIL}?subject=`)).toBe(true);
  // Spaces must be %20: mail apps show a + as a plus sign.
  expect(url).not.toContain('+');
  const [subject, body] = url
    .split('?')[1]
    .split('&')
    .map(part => decodeURIComponent(part.split('=')[1]));
  return {subject, body};
};

test('a person report needs a reason, then opens a filled-in email', async () => {
  await render(<ReportSheet target={{person}} onClose={jest.fn()} />);
  expect(
    view.root.findByProps({label: 'Continue in email'}).props.disabled,
  ).toBe(true);
  await press({accessibilityLabel: 'Spam'});
  expect(
    view.root.findByProps({accessibilityLabel: 'Spam'}).props
      .accessibilityState,
  ).toEqual({checked: true});
  await press({label: 'Continue in email'});
  const {subject, body} = sentMail();
  expect(subject).toBe('Trakio report: Spam');
  expect(body).toContain('Rahul & Co?');
  expect(body).toContain('User ID: rahul');
  expect(body).toContain('Reported by: me');
  expect(body).not.toContain('Message');
  // The app can't know the email was sent, so it must not say it was.
  expect(shown()).toContain('Press Send in your email app');
  expect(shown()).not.toContain('Report sent');
});

test('a message report carries the readable text and says so first', async () => {
  await render(<ReportSheet target={{person, message}} onClose={jest.fn()} />);
  expect(shown()).toContain('readable copy');
  await press({accessibilityLabel: 'Harassment or bullying'});
  await press({label: 'Continue in email'});
  const {body} = sentMail();
  expect(body).toContain(message.text);
  expect(body).toContain(message.sentAt);
  expect(body).toContain('nonce-1');
});

test('a very long message is cut without breaking an emoji', async () => {
  await render(
    <ReportSheet
      target={{person, message: {...message, text: 'a' + '😀'.repeat(5000)}}}
      onClose={jest.fn()}
    />,
  );
  await press({accessibilityLabel: 'Spam'});
  await press({label: 'Continue in email'});
  expect(sentMail().body).toContain('😀 [cut]');
});

test('with no email app, the address and report can be copied', async () => {
  openURL.mockRejectedValue(new Error('No activity'));
  await render(<ReportSheet target={{person}} onClose={jest.fn()} />);
  await press({accessibilityLabel: 'Spam'});
  await press({label: 'Continue in email'});
  const copy = view.root
    .findAllByProps({selectable: true})
    .map(node => node.props.children)
    .join('\n');
  expect(copy).toContain(REPORT_EMAIL);
  expect(copy).toContain('User ID: rahul');
  expect(shown()).not.toContain('Press Send in your email app');
  openURL.mockResolvedValue(true);
  await press({label: 'Try again'});
  expect(shown()).toContain('Press Send in your email app');
});

const relationship = {
  friendId: 'rahul',
  isFriend: true,
  isPlaceholder: false,
  relation: 'friend',
  blockedByMe: false,
  available: true,
  balance: 800,
  parts: [],
  hasOutstandingBalance: true,
  groups: [],
  canUnfriend: false,
  canBlock: false,
};
const sheet = (isPlaceholder = false) => (
  <PersonSheet
    person={{id: 'rahul', name: 'Rahul', parts: [], isPlaceholder}}
    onClose={jest.fn()}
    onChanged={jest.fn()}
  />
);

test.each([
  ['Block is disabled', async () => relationship],
  ['they are blocked', async () => ({...relationship, blockedByMe: true})],
  [
    'the relationship fails to load',
    async () => {
      throw new Error('offline');
    },
  ],
])('Report stays available when %s', async (_, load) => {
  (friendsApi.relationship as jest.Mock).mockImplementation(load);
  await render(sheet());
  await press({label: 'Report'});
  expect(view.root.findByProps({label: 'Report Rahul'}).props.visible).toBe(
    true,
  );
});

test('someone who has not joined cannot be reported', async () => {
  (friendsApi.relationship as jest.Mock).mockResolvedValue({
    ...relationship,
    isPlaceholder: true,
  });
  await render(sheet(true));
  expect(view.root.findAllByProps({label: 'Report'})).toHaveLength(0);
});

const chat = {
  id: 1,
  message: 'cipher',
  nonce: 'nonce-1',
  sender_id: 'rahul',
  receiver_id: 'me',
  sent_at: '2026-12-28T10:00:00.000Z',
  plaintext: 'Nasty',
};

test('a received message can be reported by holding it or by screen reader', async () => {
  const onReport = jest.fn();
  await render(<Bubble message={chat} mine={false} onReport={onReport} />);
  const bubble = view.root.findByProps({
    accessibilityHint: 'Press and hold to report this message',
  });
  act(() => bubble.props.onLongPress());
  act(() =>
    bubble.props.onAccessibilityAction({nativeEvent: {actionName: 'report'}}),
  );
  expect(onReport).toHaveBeenCalledTimes(2);
});

test('tapping a message still hides the keyboard', async () => {
  const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
  await render(<Bubble message={chat} mine={false} onReport={jest.fn()} />);
  act(() =>
    view.root
      .findByProps({
        accessibilityHint: 'Press and hold to report this message',
      })
      .props.onPress(),
  );
  expect(dismiss).toHaveBeenCalled();
  // Your own is a plain view, so the list hides the keyboard itself.
  await render(<Bubble message={chat} mine onReport={jest.fn()} />);
  expect(
    view.root.findAll(
      node => typeof node.props.onStartShouldSetResponder === 'function',
    ),
  ).toHaveLength(0);
});

test('your own message cannot be reported', async () => {
  await render(<Bubble message={chat} mine onReport={jest.fn()} />);
  expect(
    view.root.findAll(node => typeof node.props.onLongPress === 'function'),
  ).toHaveLength(0);
});

test('a group message from someone else can be reported, even read-only', async () => {
  const base = {
    groupId: 'g',
    messageType: 'text',
    metadata: null,
    sentAt: '2026-12-28T10:00:00.000Z',
  };
  (groupApi.getGroupMessages as jest.Mock).mockResolvedValue({
    data: {
      success: true,
      data: [
        {...base, id: 'a', senderId: 'me', senderName: 'Me', message: 'Hi'},
        {
          ...base,
          id: 'b',
          senderId: 'rahul',
          senderName: 'Rahul',
          message: 'Nasty',
        },
      ],
    },
  });
  await render(<GroupChat groupId="g" isEmbedded readOnly />);
  const [target, ...others] = view.root.findAll(
    node =>
      node.props.accessibilityHint ===
        'Press and hold to report this message' &&
      typeof node.props.onLongPress === 'function',
    {deep: false},
  );
  expect(others).toHaveLength(0);
  act(() => target.props.onLongPress());
  await press({accessibilityLabel: 'Spam'});
  await press({label: 'Continue in email'});
  const {body} = sentMail();
  expect(body).toContain('Nasty');
  expect(body).toContain('User ID: rahul');
  expect(body).toContain('Reference: b');
});
