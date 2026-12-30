import api from './api';
import type {Relation} from './friendsApi';

export interface FoundPerson {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  profilePicture: string | null;
  isPlaceholder: boolean;
  isKnown?: boolean;
  relation?: Relation;
  isNew?: boolean;
}

const peopleApi = {
  /** People you know by name; anyone else by full email or phone. */
  search: async (q: string) =>
    (await api.get('/api/users/search', {params: {q}})).data
      .data as FoundPerson[],

  /** Finds someone by email, or adds them as invited. */
  invite: async (email: string, name?: string) =>
    (await api.post('/api/users/resolve-contact', {email, name})).data
      .data as FoundPerson,

  me: async () =>
    (await api.get('/api/users/me')).data.data as {
      id: string;
      name: string;
      email: string;
      phoneNumber: string | null;
      profilePicture: string | null;
      userLoginProvider: string | null;
    },

  updateProfile: (data: {name?: string; phoneNumber?: string}) =>
    api.put('/api/users/update-profile', data),

  removeProfilePhoto: () => api.delete('/api/users/profile-photo'),

  /** Deletes your account for good. Shared splits stay, as "Deleted user". */
  deleteAccount: () => api.delete('/api/users/me'),
};

export default peopleApi;
