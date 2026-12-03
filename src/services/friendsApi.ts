import {timeOf} from '../ui/format';
import api from './api';

export interface FriendBalance {
  friendId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  image: string | null;
  isFriend: boolean;
  isPlaceholder: boolean;
  /** Above zero: they owe you. */
  balance: number;
  parts: {groupId: string | null; groupName: string | null; amount: number}[];
  lastMessage: string | null;
  nonce: string | null;
  lastMessageTime: string | null;
}

export interface BalanceSummary {
  youOwe: number;
  youAreOwed: number;
  net: number;
}

export interface FriendRequest {
  friendId: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
  status: string;
}

const friendsApi = {
  /** Friends, invited people and anyone with an open balance. */
  getPeople: async () => {
    const response = await api.get('/api/friends');
    return response.data.data as {
      summary: BalanceSummary;
      people: FriendBalance[];
    };
  },

  /** Accepted friends only, most recent chat first. */
  getFriends: async () => {
    const {people} = await friendsApi.getPeople();
    return people
      .filter(person => person.isFriend)
      .sort((a, b) => timeOf(b.lastMessageTime) - timeOf(a.lastMessageTime));
  },

  getRequests: async () => {
    const response = await api.get('/api/friends/requests');
    return response.data.data as {
      received: FriendRequest[];
      sent: FriendRequest[];
    };
  },

  sendRequest: (friendId: string) =>
    api.post('/api/friends/request', {friendId}),

  respond: (friendId: string, action: 'accept' | 'reject') =>
    api.post('/api/friends/respond', {friendId, action}),
};

export default friendsApi;
