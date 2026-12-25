import type { SubscriptionPlan, SubscriptionTier, UserProfile } from '../types/models';
import { apiRequest } from './apiClient';

export const subscriptionService = {
  async listPlans(): Promise<SubscriptionPlan[]> {
    return apiRequest<SubscriptionPlan[]>('/subscriptions/plans');
  },

  async updateSubscription(userId: string, tier: SubscriptionTier): Promise<UserProfile> {
    return apiRequest<UserProfile>(`/users/${userId}/subscription`, {
      method: 'PUT',
      body: JSON.stringify({ tier }),
    });
  },
};
