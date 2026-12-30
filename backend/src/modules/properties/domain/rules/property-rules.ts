import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PropertyPurpose, PropertyStatus, PropertyType, Role } from '@prisma/client';
import { AuthenticatedUser } from '../../../../common/types/authenticated-user.interface';

export const PROPERTY_MANAGER_ROLES: readonly Role[] = [
  Role.OWNER,
  Role.BROKER,
  Role.DEVELOPER,
  Role.ADMIN,
] as const;

export const MAX_IMAGES_PER_PROPERTY = 12;

export interface PropertyOwnershipSnapshot {
  id: string;
  owner_id: string;
  status: PropertyStatus;
}

export interface PropertyCompletenessSnapshot {
  title?: string | null;
  description?: string | null;
  property_type?: PropertyType | null;
  purpose?: PropertyPurpose | null;
  price?: unknown;
  location_city?: string | null;
  location_district?: string | null;
  area_sqm?: unknown;
}

/**
 * Ensures only the listing owner (with an approved management role) or an ADMIN
 * can modify, delete, manage images, or view private inquiries for a property.
 */
export function assertCanManageProperty(
  property: Pick<PropertyOwnershipSnapshot, 'owner_id'>,
  actor: Pick<AuthenticatedUser, 'id' | 'role'>,
): void {
  if (actor.role === Role.ADMIN) {
    return;
  }
  if (!PROPERTY_MANAGER_ROLES.includes(actor.role) || property.owner_id !== actor.id) {
    throw new ForbiddenException('You do not have permission to manage this property.');
  }
}

/**
 * Ensures a listing has all required fields before submitting for review (PENDING).
 */
export function assertReadyForSubmission(property: PropertyCompletenessSnapshot): void {
  const missing: string[] = [];
  if (!property.title || property.title.trim().length < 3) {
    missing.push('title');
  }
  if (!property.description || property.description.trim().length < 10) {
    missing.push('description');
  }
  if (!property.property_type) {
    missing.push('propertyType');
  }
  if (!property.purpose) {
    missing.push('purpose');
  }
  const priceNum =
    property.price !== null && property.price !== undefined ? Number(property.price) : NaN;
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    missing.push('price');
  }
  if (!property.location_city || property.location_city.trim().length < 2) {
    missing.push('city');
  }
  const areaNum =
    property.area_sqm !== null && property.area_sqm !== undefined
      ? Number(property.area_sqm)
      : NaN;
  if (!Number.isFinite(areaNum) || areaNum <= 0) {
    missing.push('areaSqm');
  }

  if (missing.length > 0) {
    throw new BadRequestException(
      `Property is missing required fields before submitting for review: ${missing.join(', ')}.`,
    );
  }
}

/**
 * Resolves and validates a requested status transition based on caller role.
 * Non-admin owners cannot directly self-publish unreviewed listings.
 */
export function resolvePropertyStatusTransition(
  current: PropertyOwnershipSnapshot,
  requested: PropertyStatus,
  actorRole: Role,
): PropertyStatus {
  if (actorRole === Role.ADMIN) {
    return requested;
  }

  if (current.status === requested) {
    return current.status;
  }

  // Owners may deactivate published or pending listings at any time
  if (requested === PropertyStatus.INACTIVE) {
    if (
      current.status === PropertyStatus.PUBLISHED ||
      current.status === PropertyStatus.PENDING
    ) {
      return PropertyStatus.INACTIVE;
    }
    throw new BadRequestException(
      `Cannot deactivate a property while its status is ${current.status}.`,
    );
  }

  // Owners may submit INACTIVE or REJECTED listings for review (PENDING)
  if (requested === PropertyStatus.PENDING) {
    if (
      current.status === PropertyStatus.REJECTED ||
      current.status === PropertyStatus.INACTIVE
    ) {
      return PropertyStatus.PENDING;
    }
    throw new BadRequestException(
      `Cannot submit a ${current.status} property for review.`,
    );
  }

  // Non-admins requesting PUBLISHED on INACTIVE route through admin review (PENDING)
  if (requested === PropertyStatus.PUBLISHED) {
    if (current.status === PropertyStatus.INACTIVE) {
      return PropertyStatus.PENDING;
    }
    throw new ForbiddenException(
      'Only administrators can publish listings before review approval.',
    );
  }

  throw new ForbiddenException('You are not permitted to set this property status.');
}
