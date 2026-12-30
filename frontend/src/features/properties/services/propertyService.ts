import { API_BASE_URL, apiRequest, buildQueryString } from '@shared/services/apiClient';
import type { PaginatedResult, PropertyStatus } from '@shared/types';
import type {
  OwnerStats,
  PropertyImageItem,
  PropertyInquiryItem,
  PropertyItem,
  PropertyPayload,
} from '../types';

/**
 * Resolves a stored relative media URL (e.g. /uploads/properties/...) against the API origin.
 */
export function resolveMediaUrl(url: string): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const apiOrigin = API_BASE_URL.replace(/\/api\/v\d+\/?$/i, '');
  return `${apiOrigin}${url.startsWith('/') ? url : `/${url}`}`;
}

export const propertyService = {
  listMine(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    purpose?: string;
    propertyType?: string;
  }): Promise<PaginatedResult<PropertyItem>> {
    return apiRequest<PaginatedResult<PropertyItem>>(
      `/properties/mine${buildQueryString(params)}`,
    );
  },

  getOwnerStats(): Promise<OwnerStats> {
    return apiRequest<OwnerStats>('/properties/mine/stats');
  },

  listOwnerInquiries(params: {
    page?: number;
    limit?: number;
    propertyId?: string;
  }): Promise<PaginatedResult<PropertyInquiryItem>> {
    return apiRequest<PaginatedResult<PropertyInquiryItem>>(
      `/properties/mine/inquiries${buildQueryString(params)}`,
    );
  },

  getPropertyInquiries(
    propertyId: string,
    params: { page?: number; limit?: number } = {},
  ): Promise<PaginatedResult<PropertyInquiryItem>> {
    return apiRequest<PaginatedResult<PropertyInquiryItem>>(
      `/properties/${propertyId}/inquiries${buildQueryString(params)}`,
    );
  },

  getForManagement(id: string): Promise<PropertyItem> {
    return apiRequest<PropertyItem>(`/properties/${id}/manage`);
  },

  create(payload: PropertyPayload): Promise<PropertyItem> {
    return apiRequest<PropertyItem>('/properties', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Omit<Partial<PropertyPayload>, 'submitForReview'>): Promise<PropertyItem> {
    return apiRequest<PropertyItem>(`/properties/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  submitForReview(id: string): Promise<PropertyItem> {
    return apiRequest<PropertyItem>(`/properties/${id}/submit`, {
      method: 'POST',
    });
  },

  updateStatus(id: string, status: PropertyStatus): Promise<PropertyItem> {
    return apiRequest<PropertyItem>(`/properties/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  remove(id: string): Promise<{ deleted: boolean; id: string }> {
    return apiRequest<{ deleted: boolean; id: string }>(`/properties/${id}`, {
      method: 'DELETE',
    });
  },

  uploadImages(
    propertyId: string,
    files: File[],
    primaryIndex?: number,
  ): Promise<PropertyImageItem[]> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    if (primaryIndex !== undefined && primaryIndex >= 0) {
      formData.append('primaryIndex', String(primaryIndex));
    }
    return apiRequest<PropertyImageItem[]>(`/properties/${propertyId}/images`, {
      method: 'POST',
      body: formData,
    });
  },

  setPrimaryImage(propertyId: string, imageId: string): Promise<PropertyImageItem[]> {
    return apiRequest<PropertyImageItem[]>(
      `/properties/${propertyId}/images/${imageId}/primary`,
      { method: 'PATCH' },
    );
  },

  deleteImage(propertyId: string, imageId: string): Promise<{ deleted: boolean; id: string }> {
    return apiRequest<{ deleted: boolean; id: string }>(
      `/properties/${propertyId}/images/${imageId}`,
      { method: 'DELETE' },
    );
  },
};
