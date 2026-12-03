import api from './api';

export interface Spend {
  kind: 'personal' | 'split';
  id: string;
  amount: string;
  description: string | null;
  categoryId: number | null;
  category: string | null;
  paymentMethod: string | null;
  groupName: string | null;
  expenseDate: string;
}

export interface MoneySummary {
  month: number;
  year: number;
  income: number;
  budget: number | null;
  personal: number;
  splitShare: number;
  spent: number;
  left: number | null;
  saved: number;
  byCategory: {
    categoryId: number;
    name: string;
    personal: number;
    splitShare: number;
    amount: number;
    percentage: number;
  }[];
  recent: Spend[];
}

export interface Option {
  id: number;
  name: string;
}

const moneyApi = {
  summary: async (month?: number, year?: number) =>
    (await api.get('/api/expense/summary', {params: {month, year}})).data
      .data as MoneySummary,

  list: async (params: {
    filter?: string;
    source?: 'personal' | 'split';
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    page?: number;
    limit?: number;
  }) =>
    (await api.get('/api/expense', {params})).data.data as {
      expenses: Spend[];
      total: string;
      count: number;
    },

  add: (expense: {
    amount: number;
    description: string;
    category?: number | null;
    expenseDate?: string;
    paymentMethod?: number | null;
  }) => api.post('/api/expense/add', {expenses: [expense]}),

  remove: (id: string) => api.delete(`/api/expense/${id}`),

  setPlan: (plan: {income?: number | null; budget?: number | null}) =>
    api.put('/api/expense/plan', plan),

  options: async () =>
    (await api.get('/api/expense/options')).data.data as {
      categories: Option[];
      paymentMethods: Option[];
    },
};

export default moneyApi;
