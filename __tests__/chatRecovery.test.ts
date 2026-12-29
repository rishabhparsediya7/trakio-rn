import nacl from 'tweetnacl';
import * as naclUtil from 'tweetnacl-util';
import {
  createRecoveryBackup,
  openRecoveryBackup,
} from '../src/features/chat/security/recovery';

describe('chat recovery backup', () => {
  it('restores only with the user-held recovery key', () => {
    const secret = naclUtil.encodeBase64(nacl.box.keyPair().secretKey);
    const {code, backup} = createRecoveryBackup(secret);
    expect(backup.version).toBe(2);
    expect(JSON.stringify(backup)).not.toContain(secret);
    expect(openRecoveryBackup(backup, code)).toBe(secret);
    expect(() =>
      openRecoveryBackup(backup, naclUtil.encodeBase64(nacl.randomBytes(32))),
    ).toThrow('Recovery key does not match');
  });
});
