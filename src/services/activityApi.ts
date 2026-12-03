import api from './api';

export interface ActivityLogItem {
  id: string;
  userId: string;
  groupId: string | null;
  groupName: string | null;
  splitExpenseId: string | null;
  action: string;
  description: string;
  metadata: any;
  isRead: boolean;
  createdAt: string;
  actorName: string;
  actorPhoto: string | null;
}

const activityApi = {
  getFeed: async (page: number = 1) => {
    const response = await api.get('/api/activity', {params: {page}});
    return response.data.data as ActivityLogItem[];
  },

  getUnreadCount: async () => {
    const response = await api.get('/api/activity/unread');
    return response.data.data.count as number;
  },

  markSeen: () => api.post('/api/activity/seen'),
};

export default activityApi;
