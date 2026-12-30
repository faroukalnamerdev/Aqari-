export type Role = 'BUYER' | 'USER' | 'OWNER' | 'BROKER' | 'DEVELOPER' | 'ADMIN';
export type PropertyType =
  | 'APARTMENT'
  | 'VILLA'
  | 'DUPLEX'
  | 'TOWNHOUSE'
  | 'LAND'
  | 'COMMERCIAL'
  | 'OFFICE'
  | 'BUILDING';
export type ListingPurpose = 'SALE' | 'RENT';
export type FinishingCondition =
  | 'LUXURY'
  | 'SUPER_DELUXE'
  | 'DELUXE'
  | 'STANDARD'
  | 'SEMI_FINISHED'
  | 'UNFINISHED';
export type PropertyStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'REJECTED' | 'INACTIVE';
export type InquiryStatus = 'NEW' | 'READ' | 'RESPONDED' | 'CLOSED';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}
