/**
 * Pure domain business rules for Broker profiles, properties, and inquiries.
 * Framework-agnostic (no NestJS / Prisma dependencies).
 */

export const BROKER_ALLOWED_PROPERTY_STATUSES = [
  'DRAFT',
  'PENDING',
  'PUBLISHED',
  'PAUSED',
  'ARCHIVED',
] as const;

export type BrokerPropertyStatus = (typeof BROKER_ALLOWED_PROPERTY_STATUSES)[number];

export function canManageBrokerProfile(
  actorUserId: string,
  actorRole: string,
  profileUserId: string,
): boolean {
  if (actorRole === 'ADMIN') return true;
  return actorRole === 'BROKER' && actorUserId === profileUserId;
}

export function canManageBrokerProperty(
  actorUserId: string,
  actorRole: string,
  brokerProfileUserId: string | null,
): boolean {
  if (actorRole === 'ADMIN') return true;
  if (!brokerProfileUserId) return false;
  return actorRole === 'BROKER' && actorUserId === brokerProfileUserId;
}

export function canChangeApprovalStatus(actorRole: string): boolean {
  return actorRole === 'ADMIN';
}

export function validateYearsOfExperience(years?: number): boolean {
  if (years === undefined) return true;
  return Number.isInteger(years) && years >= 0 && years <= 70;
}

export function isAllowedBrokerStatusTransition(
  currentStatus: string,
  nextStatus: string,
  actorRole: string,
): boolean {
  if (actorRole === 'ADMIN') return true;
  if (currentStatus === nextStatus) return true;

  const allowedTransitions: Record<string, string[]> = {
    DRAFT: ['PENDING', 'ARCHIVED'],
    PENDING: ['DRAFT', 'PAUSED', 'ARCHIVED'],
    PUBLISHED: ['PAUSED', 'ARCHIVED'],
    PAUSED: ['PUBLISHED', 'PENDING', 'ARCHIVED'],
    REJECTED: ['DRAFT', 'PENDING', 'ARCHIVED'],
    INACTIVE: ['PENDING', 'PUBLISHED', 'ARCHIVED'],
    ARCHIVED: ['DRAFT', 'PENDING'],
  };

  return (allowedTransitions[currentStatus] ?? []).includes(nextStatus);
}

export function sanitizeStringList(items?: string[]): string[] | undefined {
  if (!items) return undefined;
  return Array.from(
    new Set(
      items
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= 100),
    ),
  );
}

export function calculatePublishedRate(published: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((published / total) * 1000) / 10;
}
