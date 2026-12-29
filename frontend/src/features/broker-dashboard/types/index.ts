import type {
  ApprovalStatus,
  InquiryStatus,
  PaginatedResponse,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
} from '@shared/types';

export type BrokerNavTab =
  | 'overview'
  | 'properties'
  | 'inquiries'
  | 'ai-matching'
  | 'profile';

export interface BrokerProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  companyName: string | null;
  licenseNumber: string | null;
  licenseExpiresAt: string | null;
  bio: string | null;
  yearsOfExperience: number;
  contactEmail: string | null;
  contactPhone: string | null;
  serviceAreas: string[];
  specializations: string[];
  approvalStatus: ApprovalStatus;
  managedPropertiesCount?: number;
}

export interface BrokerDashboardStats {
  managedProperties: number;
  publishedListings: number;
  pendingReview: number;
  totalInquiries: number;
  activeClients: number;
  activeInquiries: number;
  aiRecommendationsCount: number;
  publishedRate: number;
  aiDisclaimer: string;
}

export interface BrokerPropertyInquirySummary {
  id: string;
  clientName: string;
  budget: number | null;
  status: InquiryStatus;
  createdAt: string;
}

export interface BrokerProperty {
  id: string;
  code: string;
  title: string;
  description: string | null;
  type: PropertyType;
  purpose: PropertyPurpose;
  status: PropertyStatus;
  price: number;
  areaSqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  city: string;
  district: string | null;
  address: string | null;
  imageUrl: string | null;
  aiMatchScore: number | null;
  aiMatchNote: string | null;
  inquiries?: BrokerPropertyInquirySummary[];
  _count?: { inquiries: number };
  updatedAt: string;
}

export interface BrokerPropertyDetail extends BrokerProperty {
  inquiries?: Array<{
    id: string;
    clientName: string;
    clientEmail: string | null;
    clientPhone: string | null;
    budget: number | null;
    message: string;
    status: InquiryStatus;
    createdAt: string;
  }>;
  project?: { id: string; name: string; code: string; location: string } | null;
}

export interface BrokerInquiry {
  id: string;
  clientName: string;
  clientEmail: string | null;
  clientPhone: string | null;
  budget: number | null;
  financingType: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  property: {
    id: string;
    code: string;
    title: string;
    city: string;
    district: string | null;
    price: number;
  } | null;
}

export interface UpdateBrokerProfilePayload {
  fullName?: string;
  profileImage?: string;
  companyName?: string;
  licenseNumber?: string;
  licenseExpiresAt?: string;
  bio?: string;
  yearsOfExperience?: number;
  contactEmail?: string;
  contactPhone?: string;
  serviceAreas?: string[];
  specializations?: string[];
}

export interface SaveBrokerPropertyPayload {
  title: string;
  description?: string;
  type: PropertyType;
  purpose: PropertyPurpose;
  status?: PropertyStatus;
  price: number;
  areaSqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  city: string;
  district?: string;
  address?: string;
  imageUrl?: string;
}

export type BrokerPropertiesPage = PaginatedResponse<BrokerProperty>;
export type BrokerInquiriesPage = PaginatedResponse<BrokerInquiry>;
