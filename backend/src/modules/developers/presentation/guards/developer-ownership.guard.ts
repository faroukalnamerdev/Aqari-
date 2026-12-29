import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator';
import { DevelopersRepository } from '../../infrastructure/repositories';
import { canManageDeveloperProfile } from '../../domain/rules';

@Injectable()
export class DeveloperOwnershipGuard implements CanActivate {
  constructor(private readonly developersRepo: DevelopersRepository) {}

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

    const developerId = request.params?.id;
    if (!developerId) {
      return true;
    }

    const profile = await this.developersRepo.findById(developerId);
    if (!profile) {
      throw new NotFoundException('Developer profile not found.');
    }

    if (!canManageDeveloperProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You do not own this developer profile.');
    }

    return true;
  }
}
