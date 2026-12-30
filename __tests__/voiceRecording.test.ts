import {NativeModules} from 'react-native';
import {
  startVoiceRecording,
  stopVoiceRecording,
} from '../src/services/nativeMedia';

jest.mock('react-native', () => ({
  Platform: {OS: 'android'},
  PermissionsAndroid: {
    PERMISSIONS: {RECORD_AUDIO: 'mic'},
    RESULTS: {GRANTED: 'granted'},
    request: jest.fn().mockResolvedValue('granted'),
  },
  NativeModules: {
    TrakioMedia: {
      startRecording: jest.fn(),
      recordingLevel: jest.fn(),
      stopRecording: jest.fn().mockResolvedValue('recorded audio'),
      cancelRecording: jest.fn(),
    },
  },
}));

const recorder = NativeModules.TrakioMedia;
beforeEach(() => jest.clearAllMocks());

test.each([0, 9])('discards silent recordings with peak %i', async peak => {
  recorder.recordingLevel.mockResolvedValueOnce(0).mockResolvedValueOnce(peak);
  await startVoiceRecording();
  expect(await stopVoiceRecording()).toBeNull();
  expect(recorder.cancelRecording).toHaveBeenCalledTimes(1);
  expect(recorder.stopRecording).not.toHaveBeenCalled();
});

test('keeps a short note with speech even before the first timer tick', async () => {
  recorder.recordingLevel.mockResolvedValueOnce(0).mockResolvedValueOnce(7544);
  await startVoiceRecording();
  expect(await stopVoiceRecording()).toBe('recorded audio');
  expect(recorder.cancelRecording).not.toHaveBeenCalled();
});
