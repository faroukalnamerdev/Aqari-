export type UserRole = 'USER' | 'OWNER' | 'BROKER' | 'DEVELOPER' | 'ADMIN';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export type PropertyType =
  | 'VILLA'
  | 'APARTMENT'
  | 'FLOOR'
  | 'TOWNHOUSE'
  | 'DUPLEX'
  | 'OFFICE'
  | 'COMMERCIAL'
  | 'LAND';

export type PropertyPurpose = 'SALE' | 'RENT';

export type PropertyStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'REJECTED'
  | 'INACTIVE'
  | 'ARCHIVED';

export type ProjectStatus =
  | 'PLANNING'
  | 'DRAFT'
  | 'PENDING'
  | 'ACTIVE'
  | 'UNDER_CONSTRUCTION'
  | 'READY'
  | 'SOLD_OUT'
  | 'REJECTED'
  | 'INACTIVE'
  | 'ARCHIVED';

export type InquiryStatus = 'NEW' | 'OPEN' | 'SCHEDULED' | 'FOLLOW_UP' | 'CLOSED';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiErrorPayload {
  statusCode?: number;
  error?: string;
  message?: string | string[];
}
