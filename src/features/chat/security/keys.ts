import AsyncStorage from '@react-native-async-storage/async-storage';
import nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {fetchChatKeys, saveRecoveryBackup} from '../api/keys';
import {decryptPassphrase, decryptPrivateKey} from './legacyCrypto';
import {
  clearPendingRecoveryKey,
  clearLegacyDeviceKeyIfMatches,
  readChatKey,
  readLegacyDeviceKey,
  readPendingRecoveryKey,
  saveChatKey,
  savePendingRecoveryKey,
} from './keyStore';
import {
  createRecoveryBackup,
  openRecoveryBackup,
  RecoveryBackup,
} from './recovery';

export type KeyState =
  | {kind: 'ready'}
  | {kind: 'save'; code: string}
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

async function publishBackup(
  userId: string,
  publicKey: string,
  secret: string,
) {
  const {code, backup} = createRecoveryBackup(secret);
  await savePendingRecoveryKey(userId, code);
  await saveRecoveryBackup(publicKey, backup);
  await AsyncStorage.removeItem('privateKey');
  await AsyncStorage.removeItem('passphrase');
  await AsyncStorage.removeItem('publicKey');
  await clearLegacyDeviceKeyIfMatches(secret);
  return {kind: 'save', code} as const;
}

export async function initializeChatKeys(): Promise<KeyState> {
  const userId = await currentUserId();
  const response = await fetchChatKeys(userId);
  if (response.status !== 200 && response.status !== 404) {
    throw new Error('Could not check chat keys');
  }
  const server = response.status === 200 ? response.data : null;
  let secret = await readChatKey(userId);
  if (secret && server && publicFromPrivate(secret) !== server.publicKey)
    secret = null;

  if (!secret && server && !server.recoveryBackup) {
    // Old installs stored keys under a shared Keychain entry or in AsyncStorage.
    for (const candidate of [
      await readLegacyDeviceKey(),
      await AsyncStorage.getItem('privateKey'),
    ]) {
      try {
        if (candidate && publicFromPrivate(candidate) === server.publicKey) {
          secret = candidate;
          break;
        }
      } catch {}
    }
  }
  if (
    !secret &&
    server &&
    !server.recoveryBackup &&
    server.cipherText &&
    server.iv
  ) {
    const wrapped = JSON.parse(server.encryptedPrivateKey);
    const passphrase = await decryptPassphrase(
      server.cipherText,
      server.iv,
      userId,
    );
    const candidate = await decryptPrivateKey(
      wrapped.cipherText,
      wrapped.iv,
      passphrase,
    );
    if (publicFromPrivate(candidate) === server.publicKey) secret = candidate;
  }

  if (secret && server) {
    await saveChatKey(userId, secret);
    if (!server.recoveryBackup)
      return publishBackup(userId, server.publicKey, secret);
    const pending = await readPendingRecoveryKey(userId);
    if (pending) {
      try {
        if (openRecoveryBackup(server.recoveryBackup, pending) === secret) {
          return {kind: 'save', code: pending};
        }
      } catch {}
      await clearPendingRecoveryKey(userId);
    }
    await AsyncStorage.removeItem('privateKey');
    await AsyncStorage.removeItem('passphrase');
    await AsyncStorage.removeItem('publicKey');
    await clearLegacyDeviceKeyIfMatches(secret);
    return {kind: 'ready'};
  }
  if (server) return {kind: 'recover'};

  if (!secret) {
    const pair = nacl.box.keyPair();
    secret = naclUtil.encodeBase64(pair.secretKey);
  }
  const publicKey = publicFromPrivate(secret);
  const {code, backup} = createRecoveryBackup(secret);
  await savePendingRecoveryKey(userId, code);
  await saveChatKey(userId, secret);
  await saveRecoveryBackup(publicKey, backup);
  return {kind: 'save', code};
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

export async function confirmRecoveryKeySaved() {
  await clearPendingRecoveryKey(await currentUserId());
}

export async function renewRecoveryKey(): Promise<string> {
  const userId = await currentUserId();
  const secret = await readChatKey(userId);
  if (!secret) throw new Error('Restore chat keys first');
  const {code} = await publishBackup(userId, publicFromPrivate(secret), secret);
  return code;
}

export async function getChatSecretKey(): Promise<Uint8Array> {
  const key = await readChatKey(await currentUserId());
  if (!key) throw new Error('Chat recovery is required');
  return naclUtil.decodeBase64(key);
}
