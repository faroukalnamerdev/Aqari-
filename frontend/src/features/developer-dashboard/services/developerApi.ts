import { apiRequest } from '@shared/services/apiClient';
import type { InquiryStatus, ProjectStatus } from '@shared/types';
import type {
  AddProjectPropertyPayload,
  DeveloperDashboardStats,
  DeveloperInquiriesPage,
  DeveloperInquiry,
  DeveloperProfile,
  DeveloperProjectsPage,
  DevelopmentProject,
  ProjectProperty,
  SaveProjectPayload,
  UpdateDeveloperProfilePayload,
} from '../types';

export function fetchDeveloperProfile(): Promise<DeveloperProfile> {
  return apiRequest<DeveloperProfile>('/developers/me/profile');
}

export function updateDeveloperProfile(
  payload: UpdateDeveloperProfilePayload,
): Promise<DeveloperProfile> {
  return apiRequest<DeveloperProfile>('/developers/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchDeveloperDashboard(): Promise<DeveloperDashboardStats> {
  return apiRequest<DeveloperDashboardStats>('/developers/me/dashboard');
}

export function fetchMyProjects(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<DeveloperProjectsPage> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<DeveloperProjectsPage>(`/projects/mine${query ? `?${query}` : ''}`);
}

export function createProject(payload: SaveProjectPayload): Promise<DevelopmentProject> {
  return apiRequest<DevelopmentProject>('/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateProject(
  projectId: string,
  payload: Partial<SaveProjectPayload>,
): Promise<DevelopmentProject> {
  return apiRequest<DevelopmentProject>(`/projects/${projectId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function updateProjectStatus(
  projectId: string,
  status: ProjectStatus,
): Promise<DevelopmentProject> {
  return apiRequest<DevelopmentProject>(`/projects/${projectId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function deleteProject(projectId: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(`/projects/${projectId}`, {
    method: 'DELETE',
  });
}

export function fetchManagedProjectProperties(projectId: string): Promise<ProjectProperty[]> {
  return apiRequest<ProjectProperty[]>(`/projects/${projectId}/manage/properties`);
}

export function addPropertyToProject(
  projectId: string,
  payload: AddProjectPropertyPayload,
): Promise<ProjectProperty> {
  return apiRequest<ProjectProperty>(`/projects/${projectId}/properties`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function removePropertyFromProject(
  projectId: string,
  propertyId: string,
): Promise<{ unlinked: boolean }> {
  return apiRequest<{ unlinked: boolean }>(`/projects/${projectId}/properties/${propertyId}`, {
    method: 'DELETE',
  });
}

export function fetchProjectInquiries(projectId: string): Promise<DeveloperInquiry[]> {
  return apiRequest<DeveloperInquiry[]>(`/projects/${projectId}/inquiries`);
}

export function fetchDeveloperInquiries(params: {
  search?: string;
  status?: string;
  projectId?: string;
  page?: number;
  limit?: number;
}): Promise<DeveloperInquiriesPage> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.projectId) qs.set('projectId', params.projectId);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<DeveloperInquiriesPage>(`/developers/me/inquiries${query ? `?${query}` : ''}`);
}

export function updateDeveloperInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<DeveloperInquiry> {
  return apiRequest<DeveloperInquiry>(`/developers/me/inquiries/${inquiryId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
