export type InquiryStatusType = 'NEW' | 'OPEN' | 'SCHEDULED' | 'FOLLOW_UP' | 'CLOSED';

export interface InquiryParticipantSummary {
  id: string;
  fullName: string;
  role: string;
  avatarUrl: string | null;
}

export interface InquiryMessageEntity {
  id: string;
  inquiryId: string;
  senderId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  sender: InquiryParticipantSummary;
}

export interface InquiryPropertyRef {
  id: string;
  code: string;
  title: string;
  price: number;
  currency: string;
  city: string;
  district: string | null;
  imageUrl: string | null;
}
