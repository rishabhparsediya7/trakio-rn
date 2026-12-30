import React from 'react';
import {PanResponder} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {Bubble} from '../src/screens/chat/friendChat/Bubble';
import {Message} from '../src/store';

jest.mock('../src/providers/ThemeContext', () => ({
  useTokens: () => ({
    brand: '#223bf0',
    onBrand: '#fff',
    surface: '#fff',
    text: '#111',
    surface2: '#eee',
    muted: '#666',
  }),
}));
jest.mock('../src/features/chat/api/voiceNotes', () => ({
  loadVoiceNote: jest.fn(),
}));
jest.mock('../src/screens/shared/ReportSheet', () => ({
  reportOnHold: () => ({}),
}));
jest.mock('../src/screens/chat/friendChat/VoicePlayer', () => ({
  VoicePlayer: 'VoicePlayer',
}));
jest.mock('../src/ui', () => ({
  Icon: 'Icon',
  T: 'T',
  Tap: 'Tap',
  toDate: (iso: string) => new Date(iso),
}));

const message: Message = {
  id: 7,
  sender_id: 'friend',
  receiver_id: 'me',
  message: 'cipher',
  nonce: 'nonce',
  sent_at: '2026-12-30T12:00:00Z',
  plaintext: 'Ok maaf Kiya',
  replyTo: {id: 6, senderId: 'me', plaintext: 'Uncle Ji, apke saath nhi'},
};
let view: ReactTestRenderer;
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
});

test('selected message shows a compact action bar and an evenly inset quote', () => {
  const reply = jest.fn(),
    pin = jest.fn(),
    more = jest.fn();
  act(() => {
    view = create(
      <Bubble
        message={message}
        mine={false}
        onReport={jest.fn()}
        selected
        onSwipeReply={reply}
        onReply={reply}
        onPin={pin}
        onMore={more}
      />,
    );
  });
  const actions = view.root.findAllByType('Tap');
  expect(actions.map(a => a.props.accessibilityLabel)).toEqual([
    'Reply message',
    'Pin message',
    'More message actions',
  ]);
  act(() => {
    actions.forEach(a => a.props.onPress());
  });
  expect(reply).toHaveBeenCalledTimes(1);
  expect(pin).toHaveBeenCalledTimes(1);
  expect(more).toHaveBeenCalledTimes(1);
  const quote = view.root
    .findAllByType('View')
    .find(v => v.props.style?.borderLeftWidth === 3);
  expect(quote?.props.style).toMatchObject({paddingLeft: 10, marginBottom: 8});
  expect(quote?.props.style).not.toHaveProperty('backgroundColor');
});

test('horizontal swipe selects reply and vertical scroll does not', () => {
  const reply = jest.fn();
  let handlers: any;
  jest.spyOn(PanResponder, 'create').mockImplementation(config => {
    handlers = config;
    return {panHandlers: {}} as any;
  });
  act(() => {
    view = create(
      <Bubble
        message={message}
        mine={false}
        onReport={jest.fn()}
        onSwipeReply={reply}
      />,
    );
  });
  expect(handlers.onMoveShouldSetPanResponder({}, {dx: 45, dy: 8})).toBe(true);
  expect(handlers.onMoveShouldSetPanResponder({}, {dx: 8, dy: 45})).toBe(false);
  act(() => handlers.onPanResponderRelease({}, {dx: 60, dy: 5}));
  expect(reply).toHaveBeenCalledTimes(1);
});

test('outgoing messages swipe left so the gesture stays inside the screen', () => {
  const reply = jest.fn();
  let handlers: any;
  jest.spyOn(PanResponder, 'create').mockImplementation(config => {
    handlers = config;
    return {panHandlers: {}} as any;
  });
  act(() => {
    view = create(
      <Bubble
        message={{...message, sender_id: 'me', receiver_id: 'friend'}}
        mine
        onReport={jest.fn()}
        onSwipeReply={reply}
      />,
    );
  });
  expect(handlers.onMoveShouldSetPanResponder({}, {dx: -45, dy: 8})).toBe(true);
  expect(handlers.onMoveShouldSetPanResponder({}, {dx: 45, dy: 8})).toBe(false);
  act(() => handlers.onPanResponderRelease({}, {dx: -60, dy: 5}));
  expect(reply).toHaveBeenCalledTimes(1);
});
