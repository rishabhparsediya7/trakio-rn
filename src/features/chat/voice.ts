export const VOICE_PREFIX = '__trakio_voice_v1__:';
export const makeVoiceMessage = (audio: string, seconds: number) =>
  `${VOICE_PREFIX}${seconds}:${audio}`;
export const parseVoiceMessage = (text?: string) => {
  if (!text?.startsWith(VOICE_PREFIX)) return null;
  const payload = text.slice(VOICE_PREFIX.length);
  const colon = payload.indexOf(':');
  const seconds = Number(payload.slice(0, colon));
  if (colon < 0 || !Number.isFinite(seconds)) return null;
  return {seconds, audio: payload.slice(colon + 1)};
};
