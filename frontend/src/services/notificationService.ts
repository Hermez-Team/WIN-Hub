import type { NotificationItem } from '../types/models';
import { apiRequest } from './apiClient';

export const notificationService = {
  async list(): Promise<NotificationItem[]> {
    return apiRequest<NotificationItem[]>('/notifications');
  },

  async markRead(notificationId: string): Promise<NotificationItem> {
    return apiRequest<NotificationItem>(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
  },

  async markAllRead(): Promise<void> {
    return apiRequest<void>('/notifications/read-all', {
      method: 'POST',
    });
  },
};
