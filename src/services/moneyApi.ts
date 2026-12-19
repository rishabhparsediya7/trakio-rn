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

export interface CategorySpend {
  /** 0 is for expenses without a category. */
  categoryId: number;
  name: string;
  personal: number;
  splitShare: number;
  amount: number;
  percentage: number;
  /** Planned for each month, or null without a limit. */
  limit: number | null;
  lastMonth: number;
}

/** Calendar month on the API's clock, numbered from 1 to 12. */
export type Period = {month: number; year: number};

export interface MoneySummary extends Period {
  /** Older APIs only support the current month's expense list. */
  isCurrentMonth?: boolean;
  income: number;
  budget: number | null;
  personal: number;
  splitShare: number;
  spent: number;
  left: number | null;
  saved: number;
  /** Whether a push is sent at 80% of a limit and when it runs out. */
  reminders: boolean;
  byCategory: CategorySpend[];
  recent: Spend[];
}

export interface Option {
  id: number;
  name: string;
}

export interface NewSpend {
  amount: number;
  description: string;
  /** Left out, the server works one out from the description. */
  category?: number | null;
  /** True when the person chose the category, so it is remembered. */
  categoryPicked?: boolean;
  expenseDate?: string;
  paymentMethod?: number | null;
}

export interface Draft {
  description: string;
  amount: number;
  expenseDate: string;
  category: number | null;
}

const moneyApi = {
  summary: async (month?: number, year?: number) =>
    (await api.get('/api/expense/summary', {params: {month, year}})).data
      .data as MoneySummary,

  list: async (params: {
    filter?: string;
    month?: number;
    year?: number;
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

  add: (...expenses: NewSpend[]) => api.post('/api/expense/add', {expenses}),

  update: (id: string, changes: Partial<NewSpend>) =>
    api.put(`/api/expense/${id}`, changes),

  /** What a note is probably about, or null when it isn't clear. */
  guessCategory: async (note: string) =>
    (await api.post('/api/expense/guess-category', {note})).data.data
      .categoryId as number | null,

  /** Reads "swiggy 320 yesterday, petrol 500" into expenses to check. */
  parseText: async (rawText: string) =>
    (await api.post('/api/expense/parse-text', {rawText})).data.data as Draft[],

  remove: (id: string) => api.delete(`/api/expense/${id}`),

  setPlan: (plan: {
    income?: number | null;
    budget?: number | null;
    reminders?: boolean;
  }) => api.put('/api/expense/plan', plan),

  /** A monthly limit for one category; null removes it. */
  setLimit: (categoryId: number, amount: number | null) =>
    api.put(`/api/expense/limits/${categoryId}`, {amount}),

  options: async () =>
    (await api.get('/api/expense/options')).data.data as {
      categories: Option[];
      paymentMethods: Option[];
    },
};

export default moneyApi;
