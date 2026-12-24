import type { AdminAnalyticsSnapshot } from '../types/models';
import { apiRequest } from './apiClient';

export const adminService = {
  async getAnalyticsSnapshot(): Promise<AdminAnalyticsSnapshot> {
    return apiRequest<AdminAnalyticsSnapshot>('/admin/analytics');
  },
};
