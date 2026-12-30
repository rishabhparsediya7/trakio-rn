import {NativeModules, PermissionsAndroid, Platform} from 'react-native';

const native = NativeModules.TrakioMedia;

export type PickedFile = {uri: string; name: string; type: string};

export const pickPdf = async (): Promise<PickedFile | null> => {
  if (Platform.OS !== 'android')
    throw new Error('PDF selection is unavailable on this device');
  return native.pickPdf();
};

// The emulator can return low-level noise even with its microphone disabled.
// 64 on a 16-bit scale is about -54 dBFS, well below typical speech peaks.
const MIN_VOICE_PEAK = 64;

export const startVoiceRecording = async () => {
  if (Platform.OS !== 'android')
    throw new Error('Voice recording is unavailable on this device');
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  );
  if (result !== PermissionsAndroid.RESULTS.GRANTED)
    throw new Error('Microphone access is needed to record a voice note');
  await native.startRecording();
  try {
    // MediaRecorder's first maxAmplitude read resets the measurement window.
    // Read once more just before stopping to cover the entire note.
    await native.recordingLevel();
  } catch (error) {
    await native.cancelRecording();
    throw error;
  }
};

export const stopVoiceRecording = async (): Promise<string | null> => {
  let peak: number;
  try {
    peak = await native.recordingLevel();
  } catch (error) {
    await native.cancelRecording();
    throw error;
  }
  if (!Number.isFinite(peak) || peak < MIN_VOICE_PEAK) {
    await native.cancelRecording();
    return null;
  }
  return native.stopRecording();
};

export const cancelVoiceRecording = async (): Promise<void> =>
  native.cancelRecording();
export const playVoice = async (data: string): Promise<number> =>
  native.playVoice(data);
export const pauseVoice = async (): Promise<void> => native.pauseVoice();
export const resumeVoice = async (): Promise<boolean> => native.resumeVoice();
export const voicePosition = async (): Promise<number> =>
  native.voicePosition();
