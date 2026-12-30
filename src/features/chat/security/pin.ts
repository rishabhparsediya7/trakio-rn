import nacl from 'tweetnacl';
import * as util from 'tweetnacl-util';
import api from '../../../services/api';
import {
  clearLegacyDeviceKeyIfMatches,
  clearPendingRecoveryKey,
  readChatKey,
  saveChatKey,
} from './keyStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

type PinCipher = {version: 3; nonce: string; ciphertext: string};

const encryptionKey = (exportKey: string) =>
  nacl.hash(util.decodeUTF8('trakio-chat-pin-v1:' + exportKey)).slice(0, 32);

async function userId() {
  const id = await AsyncStorage.getItem('userId');
  if (!id) throw new Error('Sign in first');
  return id;
}

export async function setChatPin(pin: string) {
  if (!/^\d{6}$/.test(pin)) throw new Error('Enter six digits');
  const {client, ready} =
    require('react-native-opaque') as typeof import('react-native-opaque');
  await ready;
  const id = await userId();
  const response = await api.get(`/api/chat/get-user-keys/${id}`, {
    validateStatus: s => s === 200 || s === 404,
  });
  const existing = response.status === 200 ? response.data : null;
  let secret = await readChatKey(id);
  const publicFrom = (s: string) =>
    util.encodeBase64(
      nacl.box.keyPair.fromSecretKey(util.decodeBase64(s)).publicKey,
    );
  if (secret && existing && publicFrom(secret) !== existing.publicKey)
    secret = null;
  if (!secret && existing) throw new Error('Restore your existing chats first');
  if (!secret) secret = util.encodeBase64(nacl.box.keyPair().secretKey);
  let authorization: {challenge: string; proof: string} | undefined;
  if (existing) {
    const {data: auth} = await api.post('/api/chat/pin/authorize');
    const proof = nacl.box.open(
      util.decodeBase64(auth.ciphertext),
      util.decodeBase64(auth.nonce),
      util.decodeBase64(auth.publicKey),
      util.decodeBase64(secret),
    );
    if (!proof) throw new Error('Trusted device verification failed');
    authorization = {challenge: auth.challenge, proof: util.encodeUTF8(proof)};
  }
  const start = client.startRegistration({password: pin});
  const {data} = await api.post('/api/chat/pin/register', {
    request: start.registrationRequest,
    ...authorization,
  });
  const result = client.finishRegistration({
    password: pin,
    clientRegistrationState: start.clientRegistrationState,
    registrationResponse: data.response,
  });
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const ciphertext = nacl.secretbox(
    util.decodeBase64(secret),
    nonce,
    encryptionKey(result.exportKey),
  );
  await api.post('/api/chat/pin/save', {
    publicKey: publicFrom(secret),
    ...authorization,
    backup: {
      version: 3,
      nonce: util.encodeBase64(nonce),
      ciphertext: util.encodeBase64(ciphertext),
      registrationRecord: result.registrationRecord,
    },
  });
  await saveChatKey(id, secret);
  // Remove obsolete recovery material only after the new backup is saved.
  try {
    if ((await AsyncStorage.getItem('privateKey')) === secret) {
      await AsyncStorage.multiRemove(['privateKey', 'passphrase', 'publicKey']);
    }
    await clearLegacyDeviceKeyIfMatches(secret);
    await clearPendingRecoveryKey(id);
  } catch {}
}

export async function recoverChatPin(pin: string) {
  if (!/^\d{6}$/.test(pin)) throw new Error('Enter six digits');
  const {client, ready} =
    require('react-native-opaque') as typeof import('react-native-opaque');
  await ready;
  const id = await userId();
  const start = client.startLogin({password: pin});
  const {data} = await api.post('/api/chat/pin/start', {
    request: start.startLoginRequest,
  });
  const result = client.finishLogin({
    password: pin,
    clientLoginState: start.clientLoginState,
    loginResponse: data.response,
  });
  if (!result) throw new Error('Incorrect PIN');
  const finished = await api.post('/api/chat/pin/finish', {
    request: result.finishLoginRequest,
    challenge: data.challenge,
  });
  const backup = finished.data.backup as PinCipher;
  const secret = nacl.secretbox.open(
    util.decodeBase64(backup.ciphertext),
    util.decodeBase64(backup.nonce),
    encryptionKey(result.exportKey),
  );
  if (!secret || secret.length !== nacl.box.secretKeyLength)
    throw new Error('Could not unlock chats');
  const {data: keys} = await api.get(`/api/chat/get-user-keys/${id}`);
  const pair = nacl.box.keyPair.fromSecretKey(secret);
  if (util.encodeBase64(pair.publicKey) !== keys.publicKey)
    throw new Error('Chat key does not match');
  await saveChatKey(id, util.encodeBase64(secret));
}
