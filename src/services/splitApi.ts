import api from './api';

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
  expenseDate?: string;
  paidBy: string;
  groupId?: string;
  splitType: SplitType;
  participants: SplitParticipant[];
}

export interface Split {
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
  yourShare: number;
  /** Above zero: you lent this much. Below: you borrowed it. */
  yourEffect: number;
}

const splitApi = {
  create: (data: SplitInput) => api.post('/api/split/create', data),

  getDetails: (id: string) =>
    api.get<{success: boolean; data: Split}>(`/api/split/details/${id}`),

  delete: (id: string) => api.delete(`/api/split/${id}`),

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
  settle: (data: {friendId: string; amount?: number; note?: string}) =>
    api.post('/api/split/settle', data),
};

export default splitApi;
