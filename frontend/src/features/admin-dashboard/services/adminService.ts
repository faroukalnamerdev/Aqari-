import { apiRequest, buildQueryString } from '@shared/services/apiClient';
import type {
  ComplaintStatus,
  PaginatedResult,
  PropertyStatus,
  ReportStatus,
  Role,
  UserStatus,
} from '@shared/types';
import type {
  AdminPropertyItem,
  AdminStatistics,
  AdminUserItem,
  AuditLogEntry,
  ComplaintItem,
  ListingReportItem,
  SystemSettingItem,
} from '../types';

export const adminService = {
  getStatistics(): Promise<AdminStatistics> {
    return apiRequest<AdminStatistics>('/dashboard/admin/statistics');
  },

  listUsers(params: {
    page?: number;
    limit?: number;
    role?: string;
    status?: string;
    search?: string;
  }): Promise<PaginatedResult<AdminUserItem>> {
    return apiRequest<PaginatedResult<AdminUserItem>>(`/users${buildQueryString(params)}`);
  },

  updateUserRole(id: string, role: Role): Promise<AdminUserItem> {
    return apiRequest<AdminUserItem>(`/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  updateUserStatus(id: string, status: UserStatus): Promise<AdminUserItem> {
    return apiRequest<AdminUserItem>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  listProperties(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedResult<AdminPropertyItem>> {
    return apiRequest<PaginatedResult<AdminPropertyItem>>(
      `/dashboard/admin/properties${buildQueryString(params)}`,
    );
  },

  moderateProperty(
    id: string,
    payload: { status: PropertyStatus; moderationNote?: string },
  ): Promise<AdminPropertyItem> {
    return apiRequest<AdminPropertyItem>(`/dashboard/admin/properties/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listReports(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedResult<ListingReportItem>> {
    return apiRequest<PaginatedResult<ListingReportItem>>(`/reports${buildQueryString(params)}`);
  },

  updateReport(
    id: string,
    payload: { status: ReportStatus; resolutionNote?: string },
  ): Promise<ListingReportItem> {
    return apiRequest<ListingReportItem>(`/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listComplaints(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedResult<ComplaintItem>> {
    return apiRequest<PaginatedResult<ComplaintItem>>(
      `/reports/complaints${buildQueryString(params)}`,
    );
  },

  updateComplaint(
    id: string,
    payload: { status: ComplaintStatus; resolutionNote?: string },
  ): Promise<ComplaintItem> {
    return apiRequest<ComplaintItem>(`/reports/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listAuditLogs(params: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
    actorId?: string;
  }): Promise<PaginatedResult<AuditLogEntry>> {
    return apiRequest<PaginatedResult<AuditLogEntry>>(`/audit-logs${buildQueryString(params)}`);
  },

  listSettings(): Promise<SystemSettingItem[]> {
    return apiRequest<SystemSettingItem[]>('/dashboard/admin/settings');
  },

  updateSetting(
    key: string,
    payload: { value: unknown; description?: string },
  ): Promise<SystemSettingItem> {
    return apiRequest<SystemSettingItem>(
      `/dashboard/admin/settings/${encodeURIComponent(key)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },
};
