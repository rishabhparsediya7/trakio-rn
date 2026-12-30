import React from 'react';
import {AccessibilityInfo, Animated, StyleSheet, View} from 'react-native';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {VoicePlayer} from '../src/screens/chat/friendChat/VoicePlayer';
import {VoiceWaveform} from '../src/screens/chat/friendChat/VoiceWaveform';
import * as media from '../src/services/nativeMedia';
import {T, Tap} from '../src/ui';

const mockSnack = jest.fn();
jest.mock('../src/ui', () => ({
  Tap: 'Tap',
  T: 'T',
  Icon: 'Icon',
  useSnack: () => mockSnack,
}));
jest.mock('../src/services/nativeMedia', () => ({
  playVoice: jest.fn(),
  pauseVoice: jest.fn(),
  resumeVoice: jest.fn(),
  voicePosition: jest.fn(),
}));

let view: ReactTestRenderer;
beforeEach(() => {
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
  jest.mocked(media.playVoice).mockResolvedValue(8000);
  jest.mocked(media.resumeVoice).mockResolvedValue(true);
  jest.mocked(media.voicePosition).mockResolvedValue(0);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.useRealTimers();
});

async function renderNotes(...notes: string[]) {
  await act(async () => {
    view = create(
      <>
        {notes.map(audio => (
          <VoicePlayer key={audio} audio={audio} seconds={8} color="#fff" />
        ))}
      </>,
    );
  });
}

const note = (index = 0) => view.root.findAllByType(VoicePlayer)[index];
const control = (index = 0) => note(index).findByType(Tap).props;
const countdown = (index = 0) => note(index).findByType(T).children.join('');
const waveform = (index = 0) => note(index).findByType(VoiceWaveform);
async function toggle(index = 0) {
  await act(async () => {
    control(index).onPress();
  });
}
async function tick(position: number) {
  jest.mocked(media.voicePosition).mockResolvedValue(position);
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
}

test('uses the decoded duration and keeps the pulse and countdown in sync', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  jest.mocked(media.playVoice).mockResolvedValue(7500);
  await renderNotes('first');
  expect(control().accessibilityLabel).toBe('Play voice note, 8 seconds');
  expect(countdown()).toBe('0:08');
  expect(timing).not.toHaveBeenCalled();

  await toggle();
  expect(media.playVoice).toHaveBeenCalledWith('first');
  expect(control().accessibilityLabel).toBe('Pause voice note, 8 seconds');
  await tick(3000);
  expect(countdown()).toBe('0:05');
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({duration: 4500}),
  );
});

test('pause freezes progress and resume continues the same note', async () => {
  await renderNotes('first');
  await toggle();
  await tick(3000);
  await toggle();
  expect(media.pauseVoice).toHaveBeenCalledTimes(1);
  expect(control().accessibilityLabel).toMatch(/^Play /);
  await tick(5000);
  expect(countdown()).toBe('0:05');
  expect(waveform().props).toMatchObject({playing: false, position: 3000});

  await toggle();
  expect(media.resumeVoice).toHaveBeenCalledTimes(1);
  expect(media.playVoice).toHaveBeenCalledTimes(1);
  await tick(5000);
  expect(countdown()).toBe('0:03');
});

test('completion resets the pulse and replay starts from the beginning', async () => {
  await renderNotes('first');
  await toggle();
  await tick(7250);
  expect(countdown()).toBe('0:01');
  await tick(-1);
  expect(countdown()).toBe('0:08');
  expect(waveform().props).toMatchObject({playing: false, position: 0});
  await toggle();
  expect(media.playVoice).toHaveBeenCalledTimes(2);
  expect(media.resumeVoice).not.toHaveBeenCalled();
});

test('starting a second note resets the first and only advances the second', async () => {
  await renderNotes('first', 'second');
  await toggle();
  await tick(3500);
  await toggle(1);
  await tick(1000);
  expect(media.playVoice).toHaveBeenLastCalledWith('second');
  expect(waveform().props).toMatchObject({playing: false, position: 0});
  expect(countdown()).toBe('0:08');
  expect(waveform(1).props).toMatchObject({playing: true, position: 1000});
  expect(countdown(1)).toBe('0:07');
});

test('reduced motion keeps the played bars highlighted without pulsing', async () => {
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
  const timing = jest.spyOn(Animated, 'timing');
  await renderNotes('first');
  await toggle();
  await tick(4000);
  expect(timing).not.toHaveBeenCalled();
  const bars = waveform()
    .findAllByType(View)
    .filter(bar => StyleSheet.flatten(bar.props.style).backgroundColor);
  const opacity = bars.map(
    bar => StyleSheet.flatten(bar.props.style).opacity ?? 1,
  );
  expect(opacity.length).toBeGreaterThan(0);
  expect(opacity.filter(value => value === 1)).toHaveLength(opacity.length / 2);
  expect(opacity[0]).toBeGreaterThan(opacity[opacity.length - 1]);
});

test('a failed playback shows an error and allows retry', async () => {
  jest
    .mocked(media.playVoice)
    .mockRejectedValueOnce(new Error('Invalid audio'));
  await renderNotes('first');
  await toggle();
  expect(mockSnack).toHaveBeenCalledWith('Could not play this voice note');
  expect(control().accessibilityLabel).toMatch(/^Play /);
  await toggle();
  expect(control().accessibilityLabel).toMatch(/^Pause /);
});

test('leaving chat stops polling playback position', async () => {
  await renderNotes('first');
  await toggle();
  await tick(2000);
  act(() => view.unmount());
  jest.mocked(media.voicePosition).mockClear();
  await tick(3000);
  expect(media.voicePosition).not.toHaveBeenCalled();
});

test('a late download cannot interrupt the next note', async () => {
  let complete!: (audio: string) => void;
  const load = jest.fn(
    () =>
      new Promise<string>(resolve => {
        complete = resolve;
      }),
  );
  await act(async () => {
    view = create(
      <>
        <VoicePlayer audio={load} seconds={8} color="#fff" />
        <VoicePlayer audio="second" seconds={8} color="#fff" />
      </>,
    );
  });
  expect(load).not.toHaveBeenCalled();
  await toggle();
  expect(load).toHaveBeenCalledTimes(1);
  expect(control().disabled).toBe(true);
  await toggle(1);
  await act(async () => {
    complete('first');
  });
  expect(media.playVoice).toHaveBeenCalledTimes(1);
  expect(media.playVoice).toHaveBeenCalledWith('second');
  expect(control().disabled).toBe(false);
  expect(waveform(1).props.playing).toBe(true);
});
