import {timeOf} from '../ui/format';
import api from './api';

/** Where you stand with someone: friends, or a request one of you sent. */
export type Relation = 'friend' | 'sent' | 'received' | null;

/** What asking someone turned into. */
export type RequestResult = 'sent' | 'invited' | 'friend';

export interface FriendBalance {
  friendId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  image: string | null;
  isFriend: boolean;
  isPlaceholder: boolean;
  relation: Relation;
  /** Above zero: they owe you. */
  balance: number;
  parts: {groupId: string | null; groupName: string | null; amount: number}[];
  lastMessage: string | null;
  nonce: string | null;
  lastMessageTime: string | null;
}

export interface RelationshipStatus {
  friendId: string;
  isPlaceholder: boolean;
  isFriend: boolean;
  relation: Relation;
  blockedByMe: boolean;
  available: boolean;
  balance: number;
  parts: FriendBalance['parts'];
  hasOutstandingBalance: boolean;
  groups: {id: string; name: string}[];
  canUnfriend: boolean;
  canBlock: boolean;
}

export interface BlockedPerson {
  id: string;
  name: string;
  profilePicture: string | null;
  createdAt: string;
}

export interface BalanceSummary {
  youOwe: number;
  youAreOwed: number;
  net: number;
}

export interface InvitationReview {
  token: string;
  balance: number;
  entries: {
    id: string;
    kind: 'expense' | 'payment';
    description: string;
    paidByName?: string | null;
    date?: string | null;
    amount: number;
    yourEffect: number;
    active: boolean;
  }[];
}

export interface FriendRequest {
  friendId: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
  /** Not on Trakio yet: an invite sent by email. */
  isPlaceholder: boolean;
  createdAt: string | null;
  status: string;
  review?: InvitationReview | null;
}

export interface Suggestion {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  profilePicture: string | null;
  isPlaceholder: boolean;
  relation: Relation;
  /** Groups you share, comma separated. */
  groups: string | null;
}

const friendsApi = {
  relationship: async (friendId: string) =>
    (await api.get(`/api/friends/${friendId}/relationship`)).data
      .data as RelationshipStatus,
  blocked: async () =>
    (await api.get('/api/friends/blocked')).data.data as BlockedPerson[],
  unfriend: (friendId: string) => api.post('/api/friends/unfriend', {friendId}),
  block: (friendId: string) => api.post('/api/friends/block', {friendId}),
  unblock: (friendId: string) => api.post('/api/friends/unblock', {friendId}),
  /** Friends, invited people and anyone with an open balance. */
  getPeople: async () => {
    const response = await api.get('/api/friends');
    return response.data.data as {
      summary: BalanceSummary;
      pendingInvitations?: number;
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

  /** People you split with, or who asked you, who aren't friends yet. */
  getSuggestions: async () =>
    (await api.get('/api/friends/suggestions')).data.data as Suggestion[],

  /** Asks to be friends; accepts if they asked first; re-sends an email invite. */
  sendRequest: async (friendId: string) =>
    (await api.post('/api/friends/request', {friendId})).data.data
      .result as RequestResult,

  /** Adds someone by email: a request, or an invite if they aren't on Trakio. */
  invite: async (email: string, name?: string) =>
    (await api.post('/api/friends/invite', {email, name})).data.data as {
      person: {
        id: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        isPlaceholder: boolean;
      };
      result: RequestResult;
    },

  /** Takes back a request or invite you sent. */
  cancel: (friendId: string) => api.post('/api/friends/cancel', {friendId}),

  respond: (
    friendId: string,
    action: 'accept' | 'reject',
    reviewToken?: string,
  ) => api.post('/api/friends/respond', {friendId, action, reviewToken}),
};

export default friendsApi;
