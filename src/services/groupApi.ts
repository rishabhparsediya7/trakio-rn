import api from './api';
import type {Relation} from './friendsApi';

export interface Person {
  id: string;
  name: string;
  profilePicture: string | null;
}

export interface GroupListItem {
  leftAt: string | null;
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  type: string;
  createdByUser: string;
  simplifyDebts: boolean;
  createdAt: string;
  memberCount: number;
  members: Person[];
  balanceSummary: {youAreOwed: number; youOwe: number; net: number};
  /** Your side of each debt: above zero they owe you. */
  yourDebts: {userId: string; name: string; amount: number}[];
  isSettled: boolean;
  lastEntry: {
    kind: 'expense' | 'payment';
    description: string | null;
    amount: number;
    date: string;
    paidBy: string;
    paidByName?: string;
  } | null;
}

export interface GroupMember {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  profilePicture: string | null;
  isPlaceholder: boolean;
  isMember: boolean;
  relation?: Relation;
  /** Above zero: the group owes them. */
  net: number;
}

export interface GroupDetail {
  leftAt: string | null;
  id: string;
  name: string;
  description: string | null;
  type: string;
  createdByUser: string;
  simplifyDebts: boolean;
  members: GroupMember[];
  debts: {
    from: string;
    fromName: string;
    to: string;
    toName: string;
    amount: number;
  }[];
  paymentsNeeded: {simplified: number; direct: number};
  canLeave: boolean;
  totals: {
    spent: number;
    youPaid: number;
    yourShare: number;
    byCategory: {categoryId: number | null; name: string; amount: number}[];
    perMember: {userId: string; name: string; paid: number; share: number}[];
  };
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  message: string;
  messageType: string;
  metadata: any;
  sentAt: string;
  senderName: string;
  senderProfilePicture?: string;
}

export interface CreateGroupParams {
  name: string;
  members?: string[];
  description?: string;
  type?: string;
}

const groupApi = {
  list: async ({includeLeft = false} = {}) => {
    const groups = (await api.get('/api/group/list')).data
      .data as GroupListItem[];
    return includeLeft ? groups : groups.filter(g => !g.leftAt);
  },

  details: async (groupId: string) =>
    (await api.get(`/api/group/details/${groupId}`)).data.data as GroupDetail,

  create: async (params: CreateGroupParams) =>
    (await api.post('/api/group/create', params)).data.data as {
      id: string;
      name: string;
    },

  update: (params: {
    groupId: string;
    name?: string;
    type?: string;
    simplifyDebts?: boolean;
  }) => api.post('/api/group/update', params),

  addMembers: (groupId: string, members: string[]) =>
    api.post('/api/group/addMembers', {groupId, members}),

  removeMembers: (groupId: string, members: string[]) =>
    api.post('/api/group/removeMembers', {groupId, members}),

  deleteForMe: (groupId: string) =>
    api.post('/api/group/deleteForMe', {groupId}),

  getGroupMessages: (groupId: string, page: number = 1) =>
    api.get(`/api/group/${groupId}/messages`, {params: {page}}),
};

export default groupApi;
