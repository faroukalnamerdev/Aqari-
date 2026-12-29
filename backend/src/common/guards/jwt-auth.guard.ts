import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

/**
 * Skeleton JWT authentication guard.
 * TODO: Extend AuthGuard('jwt') from @nestjs/passport and verify access tokens.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    // TODO: Implement JWT verification logic.
    throw new Error('JwtAuthGuard not implemented');
  }
}
