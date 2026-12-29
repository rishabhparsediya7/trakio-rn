import api from '../../../services/api';
import type {RecoveryBackup} from '../security/recovery';

export function fetchChatKeys(userId: string) {
  return api.get(`/api/chat/get-user-keys/${userId}`, {
    validateStatus: () => true,
  });
}

export function saveRecoveryBackup(publicKey: string, backup: RecoveryBackup) {
  return api.post('/api/chat/recovery-backup', {publicKey, backup});
}
