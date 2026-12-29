import { apiRequest } from '@shared/services/apiClient';
import type { InquiryStatus } from '@shared/types';
import type {
  InquiriesPageResponse,
  InquiryConversation,
  InquiryMessage,
  MessagesPageResponse,
} from '../types';

export function fetchInquiries(params: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<InquiriesPageResponse> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  return apiRequest<InquiriesPageResponse>(`/inquiries${query ? `?${query}` : ''}`);
}

export function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<InquiryConversation> {
  return apiRequest<InquiryConversation>(`/inquiries/${inquiryId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchInquiryMessages(inquiryId: string): Promise<MessagesPageResponse> {
  return apiRequest<MessagesPageResponse>(`/inquiries/${inquiryId}/messages?limit=150`);
}

export function sendInquiryMessage(
  inquiryId: string,
  body: string,
): Promise<InquiryMessage> {
  return apiRequest<InquiryMessage>(`/inquiries/${inquiryId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}
