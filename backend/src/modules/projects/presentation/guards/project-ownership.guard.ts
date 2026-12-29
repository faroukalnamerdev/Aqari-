import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../../../common/decorators/current-user.decorator';
import { ProjectsRepository } from '../../infrastructure/repositories';
import { canManageProject } from '../../domain/rules';

/**
 * Verifies the authenticated developer owns the target DevelopmentProject (or is ADMIN).
 */
@Injectable()
export class ProjectOwnershipGuard implements CanActivate {
  constructor(private readonly projectsRepo: ProjectsRepository) {}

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

    const projectId = request.params?.id;
    if (!projectId) {
      return true;
    }

    const project = await this.projectsRepo.findById(projectId);
    if (!project) {
      throw new NotFoundException('Development project not found.');
    }

    if (!canManageProject(user.id, user.role, project.developer.userId)) {
      throw new ForbiddenException('You do not own this development project.');
    }

    return true;
  }
}
