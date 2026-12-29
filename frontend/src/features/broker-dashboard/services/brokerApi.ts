import { apiRequest } from '@shared/services/apiClient';
import type { InquiryStatus, PropertyStatus } from '@shared/types';
import type {
  BrokerDashboardStats,
  BrokerInquiriesPage,
  BrokerInquiry,
  BrokerProfile,
  BrokerPropertiesPage,
  BrokerProperty,
  BrokerPropertyDetail,
  SaveBrokerPropertyPayload,
  UpdateBrokerProfilePayload,
} from '../types';

export function fetchBrokerProfile(): Promise<BrokerProfile> {
  return apiRequest<BrokerProfile>('/brokers/me/profile');
}

export function updateBrokerProfile(
  payload: UpdateBrokerProfilePayload,
): Promise<BrokerProfile> {
  return apiRequest<BrokerProfile>('/brokers/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchBrokerDashboard(): Promise<BrokerDashboardStats> {
  return apiRequest<BrokerDashboardStats>('/brokers/me/dashboard');
}

export function fetchBrokerProperties(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<BrokerPropertiesPage> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<BrokerPropertiesPage>(`/brokers/me/properties${query ? `?${query}` : ''}`);
}

export function fetchBrokerPropertyDetail(propertyId: string): Promise<BrokerPropertyDetail> {
  return apiRequest<BrokerPropertyDetail>(`/brokers/me/properties/${propertyId}`);
}

export function createBrokerProperty(
  payload: SaveBrokerPropertyPayload,
): Promise<BrokerProperty> {
  return apiRequest<BrokerProperty>('/brokers/me/properties', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateBrokerProperty(
  propertyId: string,
  payload: Partial<SaveBrokerPropertyPayload> & { status?: PropertyStatus },
): Promise<BrokerProperty> {
  return apiRequest<BrokerProperty>(`/brokers/me/properties/${propertyId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchBrokerInquiries(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<BrokerInquiriesPage> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<BrokerInquiriesPage>(`/brokers/me/inquiries${query ? `?${query}` : ''}`);
}

export function updateBrokerInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<BrokerInquiry> {
  return apiRequest<BrokerInquiry>(`/brokers/me/inquiries/${inquiryId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
