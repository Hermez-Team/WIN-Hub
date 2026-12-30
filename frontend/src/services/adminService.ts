import type {
  AdminAnalyticsSnapshot,
  LandingContentConfig,
  SpaceResource,
  SubscriptionPlan,
  UserProfile,
  UserRole,
} from '../types/models';
import { apiRequest } from './apiClient';

export interface AnalyticsQuery {
  from?: string;
  to?: string;
  spaceType?: string;
}

export interface CreateAdminUserPayload {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  staffPermissions?: string[];
}

export interface SpaceUpsertPayload {
  spaceName: string;
  spaceType: string;
  capacity: number;
  hourlyRate: number;
  bundle3hrRate?: number | null;
  bundle6hrRate?: number | null;
  status?: string;
  imageUrl?: string;
  perksAr?: string[];
  perksEn?: string[];
}

export interface SubscriptionPlanUpsertPayload {
  planName: string;
  monthlyPrice: number;
  includedSeatHours: number;
}

export interface CommunityWhatsappResponse {
  url: string;
  available: boolean;
}

export const STAFF_SECTION_KEYS = [
  'overview',
  'checkin',
  'bookings',
  'inventory',
  'events',
  'spaces',
  'subscriptions',
  'landing',
] as const;

export type StaffSectionKey = (typeof STAFF_SECTION_KEYS)[number];

export const adminService = {
  async getAnalyticsSnapshot(query?: AnalyticsQuery): Promise<AdminAnalyticsSnapshot> {
    const params = new URLSearchParams();
    if (query?.from) params.set('from', query.from);
    if (query?.to) params.set('to', query.to);
    if (query?.spaceType && query.spaceType !== 'ALL') params.set('spaceType', query.spaceType);
    const qs = params.toString();
    return apiRequest<AdminAnalyticsSnapshot>(`/admin/analytics${qs ? `?${qs}` : ''}`);
  },

  async listUsers(search?: string): Promise<UserProfile[]> {
    const qs = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest<UserProfile[]>(`/admin/users${qs}`);
  },

  async createUser(payload: CreateAdminUserPayload): Promise<UserProfile> {
    return apiRequest<UserProfile>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserProfile> {
    return apiRequest<UserProfile>(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  async updateUserPermissions(userId: string, staffPermissions: string[]): Promise<UserProfile> {
    return apiRequest<UserProfile>(`/admin/users/${userId}/permissions`, {
      method: 'PATCH',
      body: JSON.stringify({ staffPermissions }),
    });
  },

  async createSpace(payload: SpaceUpsertPayload): Promise<SpaceResource> {
    return apiRequest<SpaceResource>('/spaces', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSpace(resourceId: string, payload: SpaceUpsertPayload): Promise<SpaceResource> {
    return apiRequest<SpaceResource>(`/spaces/${resourceId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteSpace(resourceId: string): Promise<void> {
    return apiRequest<void>(`/spaces/${resourceId}`, {
      method: 'DELETE',
    });
  },

  async createSubscriptionPlan(payload: SubscriptionPlanUpsertPayload): Promise<SubscriptionPlan> {
    return apiRequest<SubscriptionPlan>('/subscriptions/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSubscriptionPlan(
    planId: number | string,
    payload: SubscriptionPlanUpsertPayload,
  ): Promise<SubscriptionPlan> {
    return apiRequest<SubscriptionPlan>(`/subscriptions/plans/${planId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteSubscriptionPlan(planId: number | string): Promise<void> {
    return apiRequest<void>(`/subscriptions/plans/${planId}`, {
      method: 'DELETE',
    });
  },

  async getWhatsappLink(): Promise<CommunityWhatsappResponse> {
    return apiRequest<CommunityWhatsappResponse>('/community/whatsapp');
  },

  async updateWhatsappLink(url: string): Promise<CommunityWhatsappResponse> {
    return apiRequest<CommunityWhatsappResponse>('/admin/community/whatsapp', {
      method: 'PUT',
      body: JSON.stringify({ url }),
    });
  },

  async getLandingContent(): Promise<LandingContentConfig> {
    return apiRequest<LandingContentConfig>('/landing/content');
  },

  async updateLandingContent(content: LandingContentConfig): Promise<LandingContentConfig> {
    return apiRequest<LandingContentConfig>('/admin/landing/content', {
      method: 'PUT',
      body: JSON.stringify(content),
    });
  },
};
