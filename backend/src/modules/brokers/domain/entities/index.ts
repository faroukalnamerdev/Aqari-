export type ApprovalStatusType = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface BrokerProfileEntity {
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
  approvalStatus: ApprovalStatusType;
  createdAt: string;
  updatedAt: string;
}

export interface BrokerDashboardSummary {
  managedProperties: number;
  publishedListings: number;
  pendingReview: number;
  totalInquiries: number;
  activeClients: number;
  activeInquiries: number;
  aiRecommendationsCount: number;
  publishedRate: number;
}
