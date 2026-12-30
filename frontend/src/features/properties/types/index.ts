import type {
  FinishingCondition,
  InquiryStatus,
  ListingPurpose,
  PropertyStatus,
  PropertyType,
  Role,
} from '@shared/types';

export interface PropertyImageItem {
  id: string;
  propertyId: string;
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface PropertyOwnerRef {
  id: string;
  fullName: string;
  email?: string;
  phone: string | null;
  role: Role;
}

export interface PropertyItem {
  id: string;
  title: string;
  description: string | null;
  propertyType: PropertyType;
  purpose: ListingPurpose;
  price: string | number | null;
  currency: string;
  city: string | null;
  district: string | null;
  address: string | null;
  areaSqm: string | number | null;
  rooms: number | null;
  bathrooms: number | null;
  propertyAge: number | null;
  finishingCondition: FinishingCondition | null;
  facilities: string[];
  status: PropertyStatus;
  moderationNote: string | null;
  ownerId: string;
  moderatedById: string | null;
  moderatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: PropertyOwnerRef;
  images: PropertyImageItem[];
  _count?: {
    inquiries: number;
    reports: number;
  };
}

export interface PropertyInquiryItem {
  id: string;
  propertyId: string;
  senderId: string;
  message: string;
  contact: string | null;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    title: string;
    city: string | null;
    status: PropertyStatus;
  };
  sender: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
}

export interface OwnerStats {
  total: number;
  published: number;
  pending: number;
  rejected: number;
  draft: number;
  inactive: number;
  totalInquiries: number;
  byStatus: Record<PropertyStatus, number>;
}

export interface PropertyPayload {
  title: string;
  description?: string;
  propertyType: PropertyType;
  purpose: ListingPurpose;
  price?: number;
  currency?: string;
  city?: string;
  district?: string;
  address?: string;
  areaSqm?: number;
  rooms?: number;
  bathrooms?: number;
  propertyAge?: number;
  finishingCondition?: FinishingCondition;
  facilities?: string[];
  submitForReview?: boolean;
}

export const PROPERTY_TYPE_OPTIONS: { value: PropertyType; label: string }[] = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'VILLA', label: 'Villa' },
  { value: 'DUPLEX', label: 'Duplex' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'LAND', label: 'Land' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'OFFICE', label: 'Office' },
  { value: 'BUILDING', label: 'Building' },
];

export const LISTING_PURPOSE_OPTIONS: { value: ListingPurpose; label: string }[] = [
  { value: 'SALE', label: 'For Sale' },
  { value: 'RENT', label: 'For Rent' },
];

export const CURRENCY_OPTIONS = ['SAR', 'AED', 'USD', 'EGP', 'EUR', 'GBP'] as const;

export const FINISHING_CONDITION_OPTIONS: { value: FinishingCondition; label: string }[] = [
  { value: 'LUXURY', label: 'Luxury' },
  { value: 'SUPER_DELUXE', label: 'Super Deluxe' },
  { value: 'DELUXE', label: 'Deluxe' },
  { value: 'STANDARD', label: 'Standard' },
  { value: 'SEMI_FINISHED', label: 'Semi-Finished' },
  { value: 'UNFINISHED', label: 'Unfinished' },
];

export const FACILITY_OPTIONS = [
  'Parking',
  'Elevator',
  'Swimming Pool',
  'Gym',
  'Garden',
  'Balcony',
  'Central AC',
  'Security',
  'Maid Room',
  'Storage Room',
  'Smart Home',
  'Furnished',
] as const;

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending Review',
  PUBLISHED: 'Published',
  REJECTED: 'Rejected',
  INACTIVE: 'Inactive',
};
