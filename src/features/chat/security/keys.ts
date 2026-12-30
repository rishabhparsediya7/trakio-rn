import AsyncStorage from '@react-native-async-storage/async-storage';
import nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {fetchChatKeys} from '../api/keys';
import {decryptPassphrase, decryptPrivateKey} from './legacyCrypto';
import {readChatKey, readLegacyDeviceKey, saveChatKey} from './keyStore';
import {openRecoveryBackup, RecoveryBackup} from './recovery';

export type KeyState =
  | {kind: 'ready'}
  | {kind: 'pin-setup'}
  | {kind: 'pin-recover'}
  | {kind: 'pin-change'}
  | {kind: 'recover'}
  | {kind: 'error'};

const publicFromPrivate = (secret: string) =>
  naclUtil.encodeBase64(
    nacl.box.keyPair.fromSecretKey(naclUtil.decodeBase64(secret)).publicKey,
  );

async function currentUserId() {
  const id = await AsyncStorage.getItem('userId');
  if (!id) throw new Error('Sign in before opening chat');
  return id;
}

export async function initializeChatKeys(): Promise<KeyState> {
  const userId = await currentUserId();
  const response = await fetchChatKeys(userId);
  if (response.status !== 200 && response.status !== 404)
    throw new Error('Could not check chat keys');
  const server = response.status === 200 ? response.data : null;
  let secret = await readChatKey(userId);
  if (secret && server && publicFromPrivate(secret) !== server.publicKey)
    secret = null;

  if (!server) return {kind: 'pin-setup'};
  if (server.recoveryBackup?.version === 3)
    return secret ? {kind: 'ready'} : {kind: 'pin-recover'};

  // Preserve old keys when upgrading an existing account.
  if (!secret && !server.recoveryBackup) {
    for (const candidate of [await readLegacyDeviceKey(), await AsyncStorage.getItem('privateKey')]) {
      try {
        if (candidate && publicFromPrivate(candidate) === server.publicKey) {
          secret = candidate;
          break;
        }
      } catch {}
    }
  }
  if (!secret && !server.recoveryBackup && server.cipherText && server.iv) {
    const wrapped = JSON.parse(server.encryptedPrivateKey);
    const passphrase = await decryptPassphrase(server.cipherText, server.iv, userId);
    const candidate = await decryptPrivateKey(wrapped.cipherText, wrapped.iv, passphrase);
    if (publicFromPrivate(candidate) === server.publicKey) secret = candidate;
  }
  if (!secret) return {kind: 'recover'};
  await saveChatKey(userId, secret);
  return {kind: 'pin-setup'};
}

export async function restoreChatKeys(code: string): Promise<void> {
  const userId = await currentUserId();
  const {data} = await fetchChatKeys(userId);
  if (!data?.recoveryBackup) throw new Error('No recovery backup is available');
  const secret = openRecoveryBackup(
    data.recoveryBackup as RecoveryBackup,
    code,
  );
  if (publicFromPrivate(secret) !== data.publicKey)
    throw new Error('Recovery key does not match');
  await saveChatKey(userId, secret);
}

export async function getChatSecretKey(): Promise<Uint8Array> {
  const key = await readChatKey(await currentUserId());
  if (!key) throw new Error('Chat recovery is required');
  return naclUtil.decodeBase64(key);
}
