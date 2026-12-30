import type { AuthTokens, Role, UserSummary } from '@shared/types';

export interface AuthResponse extends AuthTokens {
  user: UserSummary;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role: Exclude<Role, 'ADMIN'>;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}
