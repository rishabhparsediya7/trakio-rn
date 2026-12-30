// v1 embeds the recording. v2 contains only its duration and the nonce
// needed to authenticate and decrypt the separate audio object.
const inlinePrefix = '__trakio_voice_v1__:';
const storedPrefix = '__trakio_voice_v2__:';

export const makeVoiceMessage = (audioNonce: string, seconds: number) =>
  `${storedPrefix}${seconds}:${audioNonce}`;

export const parseVoiceMessage = (text?: string) => {
  if (!text) return null;
  const stored = text.startsWith(storedPrefix);
  if (!stored && !text.startsWith(inlinePrefix)) return null;
  const payload = text.slice(
    stored ? storedPrefix.length : inlinePrefix.length,
  );
  const colon = payload.indexOf(':');
  const seconds = Number(payload.slice(0, colon));
  const data = payload.slice(colon + 1);
  if (colon < 1 || !Number.isInteger(seconds) || seconds <= 0 || !data)
    return null;
  if (!stored) return {kind: 'inline' as const, seconds, audio: data};
  if (!/^[a-zA-Z0-9+/]{32}$/.test(data)) return null;
  return {kind: 'stored' as const, seconds, audioNonce: data};
};
