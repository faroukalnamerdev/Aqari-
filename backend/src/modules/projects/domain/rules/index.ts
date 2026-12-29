/**
 * Pure domain rules for Development Projects & Project-Property relationships.
 */

export const PUBLIC_PROJECT_STATUSES = [
  'ACTIVE',
  'UNDER_CONSTRUCTION',
  'READY',
  'SOLD_OUT',
] as const;

export function isPublicProjectStatus(status: string): boolean {
  return (PUBLIC_PROJECT_STATUSES as readonly string[]).includes(status);
}

export function canManageProject(
  actorUserId: string,
  actorRole: string,
  developerUserId: string,
): boolean {
  if (actorRole === 'ADMIN') return true;
  return actorRole === 'DEVELOPER' && actorUserId === developerUserId;
}

export function validateUnitCounts(
  totalUnits?: number,
  availableUnits?: number,
): { valid: boolean; reason?: string } {
  if (totalUnits !== undefined && (!Number.isInteger(totalUnits) || totalUnits < 0)) {
    return { valid: false, reason: 'totalUnits must be a non-negative integer.' };
  }
  if (
    availableUnits !== undefined &&
    (!Number.isInteger(availableUnits) || availableUnits < 0)
  ) {
    return { valid: false, reason: 'availableUnits must be a non-negative integer.' };
  }
  if (
    totalUnits !== undefined &&
    availableUnits !== undefined &&
    availableUnits > totalUnits
  ) {
    return { valid: false, reason: 'availableUnits cannot exceed totalUnits.' };
  }
  return { valid: true };
}

export function isAllowedProjectStatusTransition(
  currentStatus: string,
  nextStatus: string,
  actorRole: string,
): boolean {
  if (actorRole === 'ADMIN') return true;
  if (currentStatus === nextStatus) return true;

  const allowedTransitions: Record<string, string[]> = {
    PLANNING: ['DRAFT', 'PENDING', 'ARCHIVED'],
    DRAFT: ['PENDING', 'INACTIVE', 'ARCHIVED'],
    PENDING: ['DRAFT', 'INACTIVE', 'ARCHIVED'],
    ACTIVE: ['INACTIVE', 'UNDER_CONSTRUCTION', 'READY', 'SOLD_OUT', 'ARCHIVED'],
    UNDER_CONSTRUCTION: ['READY', 'INACTIVE', 'SOLD_OUT', 'ARCHIVED'],
    READY: ['SOLD_OUT', 'INACTIVE', 'ARCHIVED'],
    SOLD_OUT: ['INACTIVE', 'ARCHIVED'],
    REJECTED: ['DRAFT', 'PENDING', 'ARCHIVED'],
    INACTIVE: ['DRAFT', 'PENDING', 'ACTIVE', 'ARCHIVED'],
    ARCHIVED: ['DRAFT', 'PENDING'],
  };

  return (allowedTransitions[currentStatus] ?? []).includes(nextStatus);
}

export function resolveDeveloperInitialStatus(
  requestedStatus: string | undefined,
  actorRole: string,
): string {
  if (actorRole === 'ADMIN' && requestedStatus) {
    return requestedStatus;
  }
  if (requestedStatus === 'PLANNING' || requestedStatus === 'PENDING') {
    return requestedStatus;
  }
  return 'DRAFT';
}

export function expandProjectStatusGroup(statusFilter?: string): string[] | null {
  if (!statusFilter || statusFilter === 'ALL') return null;

  switch (statusFilter) {
    case 'DRAFT_PENDING':
      return ['DRAFT', 'PLANNING', 'PENDING'];
    case 'PUBLISHED':
      return ['ACTIVE', 'UNDER_CONSTRUCTION', 'READY', 'SOLD_OUT'];
    case 'REJECTED':
      return ['REJECTED'];
    case 'INACTIVE':
      return ['INACTIVE', 'ARCHIVED'];
    default:
      return [statusFilter];
  }
}
