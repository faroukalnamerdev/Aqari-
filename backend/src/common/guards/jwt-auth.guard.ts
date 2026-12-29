import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

interface JwtPayload {
  sub?: string;
  id?: string;
  email?: string;
  role?: string;
  fullName?: string;
}

/**
 * JWT authentication guard verifying Bearer access tokens signed with JWT_ACCESS_SECRET.
 * Fails closed with UnauthorizedException whenever token or secret is missing/invalid.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly jwtService = new JwtService();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      headers?: { authorization?: string };
      user?: AuthenticatedUser;
    }>();

    const authHeader = request.headers?.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization Bearer token.');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedException('Bearer token is empty.');
    }

    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) {
      throw new UnauthorizedException('Authentication service is not configured.');
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, { secret });
      const userId = payload.sub || payload.id;
      if (!userId || !payload.role) {
        throw new UnauthorizedException('Token payload is missing required identity claims.');
      }

      request.user = {
        id: userId,
        email: payload.email ?? '',
        role: payload.role,
        fullName: payload.fullName,
      };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }
}
