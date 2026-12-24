import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { SubscriptionTier, UserProfile } from '../types/models';
import { authService, type ProfilePatch, type RegisterPayload } from '../services/authService';
import { subscriptionService } from '../services/subscriptionService';

interface AuthContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  login: (identifier: string, password: string) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  updateProfile: (patch: ProfilePatch) => Promise<UserProfile>;
  changeSubscription: (tier: SubscriptionTier) => Promise<UserProfile>;
  refreshUser: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => authService.hasSession());

  const refreshUser = useCallback(async () => {
    if (!authService.hasSession()) {
      setUser(null);
      return null;
    }
    try {
      const profile = await authService.me();
      setUser(profile);
      return profile;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!authService.hasSession()) {
      setAuthLoading(false);
      return;
    }
    authService
      .me()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await authService.login(identifier, password);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await authService.register(payload);
    setUser(res.user);
    return res.user;
  }, []);

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await authService.updateProfile(user.userId, patch);
      setUser(updated);
      return updated;
    },
    [user],
  );

  const changeSubscription = useCallback(
    async (tier: SubscriptionTier) => {
      if (!user) throw new Error('Not authenticated');
      const updated = await subscriptionService.updateSubscription(user.userId, tier);
      setUser(updated);
      return updated;
    },
    [user],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        updateProfile,
        changeSubscription,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
