export type DeveloperApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface DeveloperProfileEntity {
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
  approvalStatus: DeveloperApprovalStatus;
  totalProjects: number;
  createdAt: string;
  updatedAt: string;
}

export interface DemandInsightItem {
  id: string;
  title: string;
  subtitle: string;
  demandGrowthLabel: string;
  isIndicative: true;
}

export interface DeveloperDashboardSummary {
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
