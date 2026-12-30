import api from '../../../services/api';
import {
  decryptMessage,
  getMySecretKey,
  getReceiverPublicKey,
} from '../security/messages';
import {parseVoiceMessage} from '../voice';

export type DirectPin = {
  messageId: number;
  pinnedAt: string;
  preview: string;
  isVoice: boolean;
} | null;

export async function getDirectPin(peerId: string): Promise<DirectPin> {
  const {data} = await api.get(`/api/chat/direct/${peerId}/pin`);
  const pin = data.data;
  if (!pin) return null;
  const [mine, theirs] = await Promise.all([
    getMySecretKey(),
    getReceiverPublicKey(peerId),
  ]);
  const preview =
    decryptMessage(pin.target.message, pin.target.nonce, theirs, mine) ??
    'Encrypted message';
  return {
    messageId: pin.messageId,
    pinnedAt: pin.pinnedAt,
    preview,
    isVoice: pin.target.isVoice || !!parseVoiceMessage(preview),
  };
}

export async function pinDirectMessage(peerId: string, messageId: number) {
  await api.put(`/api/chat/direct/${peerId}/pin`, {messageId});
}

export async function unpinDirectMessage(peerId: string) {
  await api.delete(`/api/chat/direct/${peerId}/pin`);
}
