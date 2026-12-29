import * as Keychain from 'react-native-keychain';
import * as naclUtil from 'tweetnacl-util';

const service = (userId: string) => `trakio.chat.${userId}`;
const pendingService = (userId: string) => `trakio.chat.recovery.${userId}`;

export async function readChatKey(userId: string): Promise<string | null> {
  const entry = await Keychain.getGenericPassword({service: service(userId)});
  return entry && entry.username === userId ? entry.password : null;
}

export async function saveChatKey(userId: string, privateKey: string) {
  await Keychain.setGenericPassword(userId, privateKey, {
    service: service(userId),
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function removeChatKey(userId: string) {
  await Keychain.resetGenericPassword({service: service(userId)});
  await clearPendingRecoveryKey(userId);
}

export async function readPendingRecoveryKey(userId: string) {
  const entry = await Keychain.getGenericPassword({
    service: pendingService(userId),
  });
  return entry && entry.username === userId ? entry.password : null;
}

export async function savePendingRecoveryKey(userId: string, code: string) {
  await Keychain.setGenericPassword(userId, code, {
    service: pendingService(userId),
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearPendingRecoveryKey(userId: string) {
  await Keychain.resetGenericPassword({service: pendingService(userId)});
}

/** Import a key stored by older versions only after its public key is checked. */
export async function readLegacyDeviceKey(): Promise<string | null> {
  const entry = await Keychain.getGenericPassword();
  if (!entry) return null;
  try {
    return naclUtil.encodeBase64(naclUtil.decodeBase64(entry.password));
  } catch {
    return null;
  }
}

export async function clearLegacyDeviceKeyIfMatches(secret: string) {
  const entry = await Keychain.getGenericPassword();
  if (entry && entry.password === secret) {
    await Keychain.resetGenericPassword();
  }
}
