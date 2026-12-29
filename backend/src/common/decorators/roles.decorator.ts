import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * RBAC metadata decorator for presentation-layer controllers/routes.
 * TODO: Replace string[] with shared Role enum once Prisma client is generated.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
