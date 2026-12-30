/**
 * Domain Layer — Business Rules (favorites)
 * Pure, framework-agnostic invariants for personal favorites.
 */

export function normalizePropertyId(propertyId: string): string {
  if (typeof propertyId !== 'string') {
    throw new Error('Property ID must be a string.');
  }
  const trimmed = propertyId.trim();
  if (!trimmed) {
    throw new Error('Property ID is required.');
  }
  if (trimmed.length > 128) {
    throw new Error('Property ID exceeds maximum allowed length.');
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    throw new Error('Property ID contains invalid characters.');
  }
  return trimmed;
}

export function assertOwnership(ownerUserId: string, actorUserId: string): void {
  if (!ownerUserId || !actorUserId || ownerUserId !== actorUserId) {
    throw new Error('Forbidden: Favorite record does not belong to the user.');
  }
}
