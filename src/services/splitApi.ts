import api from './api';
import type {PickedFile} from './nativeMedia';

export type SplitType = 'equal' | 'exact' | 'percent' | 'shares' | 'adjust';

/** `value` is what was typed: an amount, a percent, a share count or an extra. */
export interface SplitParticipant {
  userId: string;
  value?: number;
}

export interface SplitInput {
  description: string;
  totalAmount: number;
  category?: number;
  /** True when the person chose the category, so it is remembered. */
  categoryPicked?: boolean;
  expenseDate?: string;
  paidBy: string;
  groupId?: string;
  splitType: SplitType;
  participants: SplitParticipant[];
}

export interface HistoryEntry {
  version: number;
  action: 'created' | 'baseline' | 'updated' | 'deleted' | 'removed' | 'joined';
  createdAt: string;
  performedBy: {id: string; name: string} | null;
  description: string;
  totalAmount: number;
  yourShare: number;
  changes: {
    field: string;
    before: string | null;
    after: string | null;
    userId?: string;
    name?: string;
  }[];
}

export interface ExpenseHistory {
  expenseId: string;
  totalVersions: number;
  isDeleted: boolean;
  removed: boolean;
  history: HistoryEntry[];
  expense: Pick<
    Split,
    | 'id'
    | 'description'
    | 'totalAmount'
    | 'category'
    | 'expenseDate'
    | 'splitType'
    | 'paidBy'
    | 'paidByName'
    | 'createdBy'
    | 'createdByName'
    | 'createdAt'
  > & {
    participants: Pick<
      Split['participants'][number],
      'userId' | 'name' | 'profilePicture' | 'amountOwed'
    >[];
  };
}

export interface Split {
  version: number;
  historyCount: number;
  receipt: {url: string; type: string} | null;
  provisionalContacts?: {userId: string; status: 'pending' | 'declined'}[];
  categoryId: number | null;
  id: string;
  description: string;
  totalAmount: number;
  category: string | null;
  groupId: string | null;
  groupName: string | null;
  splitType: SplitType;
  expenseDate: string;
  paidBy: string;
  paidByName: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  canEdit: boolean;
  participants: {
    userId: string;
    name: string;
    firstName: string;
    lastName: string;
    profilePicture: string | null;
    isPayer: boolean;
    amountOwed: number;
    value: number | null;
  }[];
}

/** One row of a list: an expense, or money one person paid another. */
export interface Entry {
  kind: 'expense' | 'payment';
  id: string;
  groupId: string | null;
  groupName: string | null;
  description: string | null;
  amount: number;
  category: string | null;
  date: string;
  splitType: SplitType | null;
  paidBy: string;
  paidByName: string;
  paidTo: string | null;
  paidToName: string | null;
  batchId: string | null;
  canUndo: boolean;
  yourShare: number;
  /** Only when listed with a friend: their share of an expense. */
  theirShare: number | null;
  /** When it was added; where it sits in a chat. */
  addedAt: string;
  /** Above zero: you lent this much. Below: you borrowed it. */
  yourEffect: number;
}

const splitApi = {
  create: (data: SplitInput) => api.post('/api/split/create', data),

  uploadReceipt: (id: string, file: PickedFile) => {
    const form = new FormData();
    form.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as any);
    return api.post(`/api/split/${id}/receipt`, form, {
      headers: {'Content-Type': 'multipart/form-data'},
    });
  },

  getDetails: (id: string) =>
    api.get<{success: boolean; data: Split}>(`/api/split/details/${id}`),

  history: async (id: string) =>
    (await api.get<{data: ExpenseHistory}>(`/api/split/${id}/history`)).data
      .data,

  update: (id: string, data: Omit<SplitInput, 'groupId'> & {version: number}) =>
    api.put(`/api/split/${id}`, data),

  delete: (id: string, version: number) =>
    api.delete(`/api/split/${id}`, {params: {version}}),

  getEntries: (params: {
    groupId?: string;
    friendId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) =>
    api.get<{success: boolean; data: {entries: Entry[]; hasMore: boolean}}>(
      '/api/split/entries',
      {params},
    ),

  /** Without an amount it settles everything between you and this person. */
  settle: async (data: {
    friendId: string;
    groupId?: string | null;
    amount?: number;
    note?: string;
  }) =>
    (await api.post('/api/split/settle', data)).data.data as {
      batchId: string;
      payments: {
        id: string;
        groupId: string | null;
        payerId: string;
        payeeId: string;
        amount: number;
      }[];
    },

  /** Takes back a whole settle-up. */
  undoSettle: (batchId: string) => api.delete(`/api/split/settle/${batchId}`),

  remind: (friendId: string) => api.post('/api/split/remind', {friendId}),
};

export default splitApi;
