import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * RBAC metadata decorator for presentation-layer controllers/routes.
 */
export const Roles = (...roles: Array<Role | string>) => SetMetadata(ROLES_KEY, roles);
