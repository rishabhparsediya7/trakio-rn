import {Buffer} from 'buffer';
import nacl from 'tweetnacl';
import {
  loadVoiceNote,
  sendVoiceNote,
} from '../src/features/chat/api/voiceNotes';
import {decryptMessage} from '../src/features/chat/security/messages';
import {parseVoiceMessage} from '../src/features/chat/voice';

const mockGet = jest.fn();
const mockSecret = jest.fn();
const mockDownload = jest.fn();
const mockEmit = jest.fn();
jest.mock('../src/services/api', () => ({
  get: (path: string) => mockGet(path),
}));
jest.mock('../src/features/chat/security/keys', () => ({
  getChatSecretKey: () => mockSecret(),
}));
jest.mock('axios', () => ({
  get: (...args: unknown[]) => mockDownload(...args),
}));
jest.mock('../src/utils/socket', () => ({
  timeout: () => ({emitWithAck: mockEmit}),
}));

test('only encrypted audio is uploaded and either participant can play it on demand', async () => {
  const alice = nacl.box.keyPair();
  const bob = nacl.box.keyPair();
  const url = 'https://example.invalid/signed';
  mockGet.mockImplementation(async (path: string) => {
    if (path === '/api/chat/voice-notes/87') return {data: {data: {url}}};
    const peer = path.endsWith('/bob') ? bob : alice;
    return {data: {publicKey: Buffer.from(peer.publicKey).toString('base64')}};
  });
  mockSecret.mockResolvedValue(alice.secretKey);
  mockEmit.mockResolvedValue({ok: true, id: 87});
  const audio = Buffer.alloc(8000, 34).toString('base64');
  const sent = await sendVoiceNote('alice', 'bob', audio, 6);
  const [event, payload] = mockEmit.mock.calls[0];
  expect(event).toBe('send-voice');
  expect(payload.audio).not.toBe(audio);
  expect(sent.id).toBe(87);
  expect(JSON.stringify(sent).length).toBeLessThan(512);
  const received = decryptMessage(
    payload.message,
    payload.nonce,
    alice.publicKey,
    bob.secretKey,
  );
  expect(received).toBe(sent.plaintext);
  const note = parseVoiceMessage(received!);
  if (note?.kind !== 'stored') throw new Error('Missing audio reference');
  expect(note.seconds).toBe(6);
  expect(note.audioNonce).not.toBe(payload.nonce);
  expect(mockDownload).not.toHaveBeenCalled();
  const bytes = Uint8Array.from(Buffer.from(payload.audio, 'base64'));
  mockDownload.mockResolvedValue({data: bytes.buffer});
  await expect(loadVoiceNote(sent.id, 'bob', note.audioNonce)).resolves.toBe(
    audio,
  );
  expect(mockDownload).toHaveBeenCalledWith(
    url,
    expect.objectContaining({responseType: 'arraybuffer'}),
  );
  mockSecret.mockResolvedValue(bob.secretKey);
  await expect(loadVoiceNote(sent.id, 'alice', note.audioNonce)).resolves.toBe(
    audio,
  );
  bytes[0] ^= 1;
  await expect(
    loadVoiceNote(sent.id, 'alice', note.audioNonce),
  ).rejects.toThrow('Could not open');
});

test('legacy recordings remain inline and invalid references do not start playback', () => {
  expect(parseVoiceMessage('__trakio_voice_v1__:7:YWJj')).toEqual({
    kind: 'inline',
    seconds: 7,
    audio: 'YWJj',
  });
  expect(parseVoiceMessage('__trakio_voice_v2__:7:invalid')).toBeNull();
  expect(parseVoiceMessage('hello')).toBeNull();
});
