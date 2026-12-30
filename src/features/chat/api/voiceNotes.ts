import axios from 'axios';
import {Buffer} from 'buffer';
import nacl from 'tweetnacl';
import api from '../../../services/api';
import type {Message} from '../../../store';
import socket from '../../../utils/socket';
import {
  encryptMessage,
  getMySecretKey,
  getReceiverPublicKey,
} from '../security/messages';
import {makeVoiceMessage} from '../voice';

export async function sendVoiceNote(
  senderId: string,
  receiverId: string,
  audio: string,
  seconds: number,
  replyToId?: number,
): Promise<Message> {
  const [mine, theirs] = await Promise.all([
    getMySecretKey(),
    getReceiverPublicKey(receiverId),
  ]);
  const audioNonce = nacl.randomBytes(nacl.box.nonceLength);
  const encrypted = nacl.box(
    Buffer.from(audio, 'base64'),
    audioNonce,
    theirs,
    mine,
  );
  const plaintext = makeVoiceMessage(
    Buffer.from(audioNonce).toString('base64'),
    seconds,
  );
  const {cipher, nonce} = encryptMessage(plaintext, theirs, mine);
  const result = await socket.timeout(30000).emitWithAck('send-voice', {
    receiverId,
    message: cipher,
    nonce,
    audio: Buffer.from(encrypted).toString('base64'),
    replyToId,
  });
  if (!result?.ok || !Number.isSafeInteger(result.id)) {
    throw new Error('Could not send the voice note');
  }
  return {
    id: result.id,
    message: cipher,
    nonce,
    plaintext,
    sender_id: senderId,
    receiver_id: receiverId,
    sent_at: new Date().toISOString(),
    replyToId,
  };
}

export async function loadVoiceNote(
  id: number,
  peerId: string,
  audioNonce: string,
) {
  const [link, mine, theirs] = await Promise.all([
    api.get<{data: {url: string}}>(`/api/chat/voice-notes/${id}`),
    getMySecretKey(),
    getReceiverPublicKey(peerId),
  ]);
  // A signed R2 download must never carry the user's API authorization header.
  const response = await axios.get<ArrayBuffer>(link.data.data.url, {
    responseType: 'arraybuffer',
    timeout: 20000,
  });
  const audio = nacl.box.open(
    new Uint8Array(response.data),
    Buffer.from(audioNonce, 'base64'),
    theirs,
    mine,
  );
  if (!audio) throw new Error('Could not open this voice note');
  return Buffer.from(audio).toString('base64');
}
