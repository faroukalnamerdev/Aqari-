import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * RBAC metadata decorator for presentation-layer controllers/routes.
 * Backed directly by the Prisma Role enum.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
