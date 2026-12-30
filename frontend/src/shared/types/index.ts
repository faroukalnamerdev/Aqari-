export type Role = 'BUYER' | 'OWNER' | 'BROKER' | 'DEVELOPER' | 'ADMIN';

export const PUBLIC_REGISTRATION_ROLES: readonly Exclude<Role, 'ADMIN'>[] = [
  'BUYER',
  'OWNER',
  'BROKER',
  'DEVELOPER',
] as const;

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type PropertyStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'REJECTED' | 'INACTIVE';
export type PropertyType =
  | 'APARTMENT'
  | 'VILLA'
  | 'LAND'
  | 'COMMERCIAL'
  | 'OFFICE'
  | 'BUILDING'
  | 'DUPLEX'
  | 'TOWNHOUSE';
export type ListingPurpose = 'SALE' | 'RENT';
export type FinishingCondition =
  | 'LUXURY'
  | 'SUPER_DELUXE'
  | 'DELUXE'
  | 'STANDARD'
  | 'SEMI_FINISHED'
  | 'UNFINISHED';
export type InquiryStatus = 'OPEN' | 'CONTACTED' | 'CLOSED';
export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
export type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorEnvelope {
  success: false;
  statusCode: number;
  code: string;
  message: string;
  errors?: string[];
  path?: string;
  timestamp?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}
