import type { UserProfile } from '../types/models';
import { apiRequest, clearAuthSession, getAuthToken, setAuthToken } from './apiClient';

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  affiliation: string;
  password: string;
}

export type ProfilePatch = Partial<
  Pick<
    UserProfile,
    | 'fullName'
    | 'fullNameEn'
    | 'email'
    | 'phone'
    | 'affiliation'
    | 'affiliationEn'
    | 'bio'
    | 'bioEn'
    | 'avatarUrl'
    | 'hobbies'
    | 'socialLinks'
    | 'isPublic'
  >
> & {
  profilePhotoUrl?: string;
  currentPassword?: string;
  newPassword?: string;
};

export const authService = {
  hasSession(): boolean {
    return Boolean(getAuthToken());
  },

  async me(): Promise<UserProfile> {
    return apiRequest<UserProfile>('/auth/me');
  },

  async login(identifier: string, password: string): Promise<AuthResponse> {
    const res = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async updateProfile(userId: string, patch: ProfilePatch): Promise<UserProfile> {
    return apiRequest<UserProfile>(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async deleteMyAccount(): Promise<void> {
    await apiRequest<void>('/members/me', {
      method: 'DELETE',
    });
    clearAuthSession();
  },

  async logout(): Promise<void> {
    try {
      if (getAuthToken()) {
        await apiRequest<void>('/auth/logout', { method: 'POST' });
      }
    } catch {
      // Always clear local JWT even if server session already expired
    } finally {
      clearAuthSession();
    }
  },
};
