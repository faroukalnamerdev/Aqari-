import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator';
import { BrokersRepository } from '../../infrastructure/repositories';
import { canManageBrokerProfile } from '../../domain/rules';

/**
 * Verifies the authenticated user owns the target BrokerProfile (or is ADMIN).
 */
@Injectable()
export class BrokerOwnershipGuard implements CanActivate {
  constructor(private readonly brokersRepo: BrokersRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      params?: { id?: string };
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authentication is required.');
    }
    if (user.role === 'ADMIN') {
      return true;
    }

    const brokerId = request.params?.id;
    if (!brokerId) {
      return true;
    }

    const profile = await this.brokersRepo.findById(brokerId);
    if (!profile) {
      throw new NotFoundException('Broker profile not found.');
    }

    if (!canManageBrokerProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You do not own this broker profile.');
    }

    return true;
  }
}
