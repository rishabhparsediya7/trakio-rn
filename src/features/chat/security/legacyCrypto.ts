/** Read-only compatibility with backups created before user-held recovery keys. */
import RNSimpleCrypto from 'react-native-simple-crypto';
const PBKDF2_ITERATIONS = 100_000;
const KEY_LENGTH = 32;
const SALT = 'trakio_salt';

async function deriveKeyPBKDF2(
  passphrase: string,
  salt: string,
): Promise<string> {
  const key = await RNSimpleCrypto.PBKDF2.hash(
    passphrase,
    salt,
    PBKDF2_ITERATIONS,
    KEY_LENGTH,
    'SHA256',
  );

  return RNSimpleCrypto.utils.convertArrayBufferToHex(key);
}

export async function decryptPrivateKey(
  cipherTextHex: string,
  ivHex: string,
  passphrase: string,
): Promise<string> {
  const key = await deriveKeyPBKDF2(passphrase, SALT);

  const decrypted = await RNSimpleCrypto.AES.decrypt(
    RNSimpleCrypto.utils.convertHexToArrayBuffer(cipherTextHex),
    RNSimpleCrypto.utils.convertHexToArrayBuffer(key),
    RNSimpleCrypto.utils.convertHexToArrayBuffer(ivHex),
  );

  return RNSimpleCrypto.utils.convertArrayBufferToUtf8(decrypted);
}

export async function decryptPassphrase(
  cipherTextHex: string,
  ivHex: string,
  masterKey: string,
): Promise<string> {
  const key = await deriveKeyPBKDF2(masterKey, SALT);

  const decrypted = await RNSimpleCrypto.AES.decrypt(
    RNSimpleCrypto.utils.convertHexToArrayBuffer(cipherTextHex),
    RNSimpleCrypto.utils.convertHexToArrayBuffer(key),
    RNSimpleCrypto.utils.convertHexToArrayBuffer(ivHex),
  );

  return RNSimpleCrypto.utils.convertArrayBufferToUtf8(decrypted);
}
