import type {
  ComplaintStatus,
  PropertyStatus,
  ReportStatus,
  Role,
  UserStatus,
  UserSummary,
} from '@shared/types';

export interface UserRef {
  id: string;
  fullName: string;
  email: string;
  role?: Role;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  actor: UserRef | null;
}

export interface AdminStatistics {
  users: {
    total: number;
    newLast7Days: number;
    byRole: Record<Role, number>;
    byStatus: Record<UserStatus, number>;
  };
  properties: {
    total: number;
    pendingReview: number;
    approved: number;
    rejected: number;
    byStatus: Record<PropertyStatus, number>;
  };
  reports: {
    total: number;
    open: number;
  };
  complaints: {
    total: number;
    open: number;
  };
  recentAuditLogs: AuditLogEntry[];
}

export interface AdminPropertyItem {
  id: string;
  title: string;
  description: string | null;
  city: string | null;
  price: string | number | null;
  status: PropertyStatus;
  moderationNote: string | null;
  ownerId: string;
  moderatedById: string | null;
  moderatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: UserRef;
  moderatedBy: UserRef | null;
  _count?: { reports: number };
}

export interface ListingReportItem {
  id: string;
  propertyId: string;
  reporterId: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedById: string | null;
  resolvedAt: string | null;
  createdAt: string;
  property: { id: string; title: string; city?: string | null; status: PropertyStatus };
  reporter: UserRef;
  resolvedBy: UserRef | null;
}

export interface ComplaintItem {
  id: string;
  userId: string;
  subject: string;
  description: string;
  category: string | null;
  status: ComplaintStatus;
  resolutionNote: string | null;
  resolvedById: string | null;
  resolvedAt: string | null;
  createdAt: string;
  user: UserRef;
  resolvedBy: UserRef | null;
}

export interface SystemSettingItem {
  key: string;
  value: unknown;
  description: string | null;
  updatedById: string | null;
  updatedAt: string;
  updatedBy: UserRef | null;
}

export type AdminUserItem = UserSummary;
