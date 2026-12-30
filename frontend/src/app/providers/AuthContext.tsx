import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '@features/auth/services';
import type { AuthResponse, LoginInput, RegisterInput } from '@features/auth/types';
import {
  getStoredRefreshToken,
  registerUnauthorizedHandler,
  setAccessToken,
  setStoredRefreshToken,
} from '@shared/services/apiClient';
import type { UserSummary } from '@shared/types';

export interface AuthContextValue {
  user: UserSummary | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<UserSummary>;
  register: (input: RegisterInput) => Promise<UserSummary>;
  logout: (allDevices?: boolean) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function persistSession(session: AuthResponse): UserSummary {
  setAccessToken(session.accessToken);
  setStoredRefreshToken(session.refreshToken);
  return session.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setStoredRefreshToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(clearSession);
    return () => registerUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      const refreshToken = getStoredRefreshToken();
      if (!refreshToken) {
        if (active) setIsLoading(false);
        return;
      }
      try {
        const session = await authService.refresh(refreshToken);
        if (active) {
          setUser(persistSession(session));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (input: LoginInput): Promise<UserSummary> => {
    const session = await authService.login(input);
    const nextUser = persistSession(session);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<UserSummary> => {
    const session = await authService.register(input);
    const nextUser = persistSession(session);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(
    async (allDevices = false): Promise<void> => {
      const refreshToken = getStoredRefreshToken();
      try {
        await authService.logout(refreshToken, allDevices);
      } catch {
        // Clear local session even if server logout call fails
      } finally {
        clearSession();
      }
    },
    [clearSession],
  );

  const refreshProfile = useCallback(async (): Promise<void> => {
    const profile = await authService.me();
    setUser(profile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, isLoading, login, register, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
