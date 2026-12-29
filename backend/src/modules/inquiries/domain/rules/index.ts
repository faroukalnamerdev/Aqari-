/**
 * Pure domain rules for Inquiries & Conversations authorization and validation.
 */

export interface InquiryAccessTarget {
  clientId: string | null;
  recipientId: string | null;
  propertyOwnerId?: string | null;
}

export function canAccessInquiry(
  actorUserId: string,
  actorRole: string,
  target: InquiryAccessTarget,
): boolean {
  if (actorRole === 'ADMIN') return true;
  if (target.clientId && target.clientId === actorUserId) return true;
  if (target.recipientId && target.recipientId === actorUserId) return true;
  if (target.propertyOwnerId && target.propertyOwnerId === actorUserId) return true;
  return false;
}

export function canUpdateInquiryStatus(
  actorUserId: string,
  actorRole: string,
  target: InquiryAccessTarget,
): boolean {
  if (actorRole === 'ADMIN') return true;
  if (target.recipientId && target.recipientId === actorUserId) return true;
  if (target.propertyOwnerId && target.propertyOwnerId === actorUserId) return true;
  return false;
}

export function isRecipientOfInquiry(
  actorUserId: string,
  target: InquiryAccessTarget,
): boolean {
  return (
    (Boolean(target.recipientId) && target.recipientId === actorUserId) ||
    (Boolean(target.propertyOwnerId) && target.propertyOwnerId === actorUserId)
  );
}

export function hasValidTarget(propertyId?: string, recipientId?: string): boolean {
  return Boolean(propertyId?.trim() || recipientId?.trim());
}

export function normalizeMessageBody(body: string): string {
  return body.trim();
}
