import 'react-native-get-random-values';
import nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';

export type RecoveryBackup = {
  version: 2;
  nonce: string;
  ciphertext: string;
};

export function createRecoveryBackup(privateKey: string): {
  code: string;
  backup: RecoveryBackup;
} {
  const key = nacl.randomBytes(nacl.secretbox.keyLength);
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const encrypted = nacl.secretbox(
    naclUtil.decodeBase64(privateKey),
    nonce,
    key,
  );
  return {
    code: naclUtil.encodeBase64(key),
    backup: {
      version: 2,
      nonce: naclUtil.encodeBase64(nonce),
      ciphertext: naclUtil.encodeBase64(encrypted),
    },
  };
}

export function openRecoveryBackup(
  backup: RecoveryBackup,
  code: string,
): string {
  if (backup.version !== 2) throw new Error('Unsupported recovery backup');
  let key: Uint8Array;
  try {
    key = naclUtil.decodeBase64(code.trim());
    if (key.length !== nacl.secretbox.keyLength) throw new Error();
  } catch {
    throw new Error('Invalid recovery key');
  }
  const plaintext = nacl.secretbox.open(
    naclUtil.decodeBase64(backup.ciphertext),
    naclUtil.decodeBase64(backup.nonce),
    key,
  );
  if (!plaintext || plaintext.length !== nacl.box.secretKeyLength) {
    throw new Error('Recovery key does not match this backup');
  }
  return naclUtil.encodeBase64(plaintext);
}
