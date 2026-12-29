import type {
  ApprovalStatus,
  InquiryStatus,
  PaginatedResponse,
  ProjectStatus,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
} from '@shared/types';

export type DeveloperNavTab =
  | 'overview'
  | 'projects'
  | 'inquiries'
  | 'ai-insights'
  | 'profile';

export interface DeveloperProfile {
  id: string;
  userId: string;
  fullName: string;
  companyName: string;
  companyLogo: string | null;
  companyDescription: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  website: string | null;
  address: string | null;
  wafiLicenseNumber: string | null;
  wafiExpiresAt: string | null;
  approvalStatus: ApprovalStatus;
  totalProjects: number;
}

export interface DemandInsightItem {
  id: string;
  title: string;
  subtitle: string;
  demandGrowthLabel: string;
  isIndicative: boolean;
}

export interface DeveloperDashboardStats {
  totalProjects: number;
  activeProjects: number;
  underConstructionProjects: number;
  totalProperties: number;
  totalUnits: number;
  availableUnits: number;
  publishedProperties: number;
  publishedRate: number;
  totalInquiries: number;
  todayInquiries: number;
  avgResponseMinutes: number | null;
  demandInsights: DemandInsightItem[];
  demandDisclaimer: string;
}

export interface DevelopmentProject {
  id: string;
  code: string;
  developerId: string;
  name: string;
  location: string;
  city: string;
  district: string | null;
  imageUrl: string | null;
  description: string | null;
  status: ProjectStatus;
  reviewNotes: string | null;
  totalUnits: number;
  availableUnits: number;
  startingPrice: number | null;
  completionDate: string | null;
  isFeatured: boolean;
  propertyCount: number;
  publishedPropertyCount?: number;
  inquiryCount?: number;
  updatedAt: string;
}

export interface ProjectProperty {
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
  unitLabel: string | null;
  totalUnits: number;
  availableUnits: number;
  _count?: { inquiries: number };
}

export interface DeveloperInquiry {
  id: string;
  clientName: string;
  clientEmail: string | null;
  clientPhone: string | null;
  budget: number | null;
  financingType: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  project?: { id: string; code: string; name: string; city?: string; district?: string | null } | null;
  property?: { id: string; code: string; title: string; unitLabel?: string | null; price: number } | null;
}

export interface UpdateDeveloperProfilePayload {
  companyName?: string;
  companyLogo?: string;
  companyDescription?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  address?: string;
  wafiLicenseNumber?: string;
  wafiExpiresAt?: string;
}

export interface SaveProjectPayload {
  name: string;
  location: string;
  city: string;
  district?: string;
  imageUrl?: string;
  description?: string;
  status?: ProjectStatus;
  totalUnits?: number;
  availableUnits?: number;
  startingPrice?: number;
  completionDate?: string;
}

export interface AddProjectPropertyPayload {
  existingPropertyId?: string;
  title?: string;
  type?: PropertyType;
  purpose?: PropertyPurpose;
  price?: number;
  areaSqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  unitLabel?: string;
  totalUnits?: number;
  availableUnits?: number;
}

export type DeveloperProjectsPage = PaginatedResponse<DevelopmentProject>;
export type DeveloperInquiriesPage = PaginatedResponse<DeveloperInquiry>;
