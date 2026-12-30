import { apiRequest } from '@shared/services/apiClient';
import type { UserSummary } from '@shared/types';
import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '../types';

export const authService = {
  login(input: LoginInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuth: true,
    });
  },

  register(input: RegisterInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuth: true,
    });
  },

  refresh(refreshToken: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      skipAuth: true,
    });
  },

  logout(refreshToken?: string | null, allDevices = false): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: refreshToken || undefined, allDevices }),
      retryOnUnauthorized: false,
    });
  },

  forgotPassword(input: ForgotPasswordInput): Promise<{ message: string; expiresInMinutes?: number }> {
    return apiRequest<{ message: string; expiresInMinutes?: number }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuth: true,
    });
  },

  resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuth: true,
    });
  },

  me(): Promise<UserSummary> {
    return apiRequest<UserSummary>('/auth/me');
  },
};
