import type { InquiryStatus, PaginatedResponse } from '@shared/types';

export interface InquiryParticipant {
  id: string;
  fullName: string;
  role: string;
  avatarUrl: string | null;
}

export interface InquiryPropertySummary {
  id: string;
  code: string;
  title: string;
  price: number;
  currency: string;
  city: string;
  district: string | null;
  imageUrl: string | null;
  ownerId?: string;
}

export interface InquiryMessage {
  id: string;
  inquiryId: string;
  senderId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender: InquiryParticipant;
}

export interface InquiryConversation {
  id: string;
  propertyId: string | null;
  clientId: string | null;
  recipientId: string | null;
  clientName: string;
  clientEmail: string | null;
  clientPhone: string | null;
  budget: number | null;
  financingType: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
  property: InquiryPropertySummary | null;
  client: InquiryParticipant | null;
  recipient: InquiryParticipant | null;
  messages?: InquiryMessage[];
  _count?: { messages: number };
  unreadCount?: number;
}

export type InquiriesPageResponse = PaginatedResponse<InquiryConversation>;
export type MessagesPageResponse = PaginatedResponse<InquiryMessage>;
