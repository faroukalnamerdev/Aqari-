import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProjectStatus, PropertyStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { DevelopersService } from '../../developers/application/developers.service';
import {
  AddProjectPropertyDto,
  CreateProjectDto,
  ProjectsQueryDto,
  UpdateProjectDto,
  UpdateProjectPropertyDto,
  UpdateProjectStatusDto,
} from './dto';
import { ProjectsRepository } from '../infrastructure/repositories';
import {
  canManageProject,
  isAllowedProjectStatusTransition,
  isPublicProjectStatus,
  resolveDeveloperInitialStatus,
  validateUnitCounts,
} from '../domain/rules';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly projectsRepo: ProjectsRepository,
    private readonly developersService: DevelopersService,
  ) {}

  private formatProject(
    project: Record<string, unknown> & {
      startingPrice?: unknown;
      _count?: { properties: number; inquiries: number };
      properties?: Array<{ status: string }>;
    },
  ) {
    const publishedPropertyCount = project.properties
      ? project.properties.filter((p) => p.status === PropertyStatus.PUBLISHED).length
      : undefined;

    return {
      ...project,
      startingPrice:
        project.startingPrice != null ? Number(project.startingPrice) : null,
      propertyCount: project._count?.properties ?? project.properties?.length ?? 0,
      inquiryCount: project._count?.inquiries ?? 0,
      publishedPropertyCount,
    };
  }

  private async getProjectAndAssertOwnership(
    projectId: string,
    user: AuthenticatedUser,
  ) {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) {
      throw new NotFoundException('Development project not found.');
    }

    if (!canManageProject(user.id, user.role, project.developer.userId)) {
      throw new ForbiddenException(
        'You are not authorized to manage this development project.',
      );
    }

    return project;
  }

  async listPublicProjects(query: ProjectsQueryDto) {
    const result = await this.projectsRepo.listPublic(query);
    return {
      ...result,
      items: result.items.map((p) => this.formatProject(p)),
    };
  }

  async listMyProjects(user: AuthenticatedUser, query: ProjectsQueryDto) {
    const developer = await this.developersService.ensureMyDeveloperProfile(user);
    const result = await this.projectsRepo.listByDeveloper(developer.id, query);
    return {
      ...result,
      items: result.items.map((p) => this.formatProject(p)),
    };
  }

  async getProjectById(projectId: string, actor?: AuthenticatedUser) {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) {
      throw new NotFoundException('Development project not found.');
    }

    const isOwnerOrAdmin =
      actor && canManageProject(actor.id, actor.role, project.developer.userId);
    if (!isPublicProjectStatus(project.status) && !isOwnerOrAdmin) {
      throw new NotFoundException('Development project not found.');
    }

    return this.formatProject(project);
  }

  async createProject(user: AuthenticatedUser, dto: CreateProjectDto) {
    const developer = await this.developersService.ensureMyDeveloperProfile(user);

    const unitsCheck = validateUnitCounts(dto.totalUnits, dto.availableUnits);
    if (!unitsCheck.valid) {
      throw new BadRequestException(unitsCheck.reason);
    }

    const status = resolveDeveloperInitialStatus(
      dto.status,
      user.role,
    ) as ProjectStatus;
    const code = `DEV-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;

    const created = await this.projectsRepo.create({
      code,
      developerId: developer.id,
      name: dto.name.trim(),
      location: dto.location.trim(),
      city: dto.city.trim(),
      district: dto.district?.trim(),
      imageUrl: dto.imageUrl?.trim(),
      description: dto.description?.trim(),
      status,
      totalUnits: dto.totalUnits ?? 0,
      availableUnits: dto.availableUnits ?? 0,
      startingPrice: dto.startingPrice,
      completionDate: dto.completionDate ? new Date(dto.completionDate) : undefined,
      isFeatured: user.role === 'ADMIN' ? (dto.isFeatured ?? false) : false,
    });

    return this.formatProject(created);
  }

  async updateProject(
    projectId: string,
    user: AuthenticatedUser,
    dto: UpdateProjectDto,
  ) {
    const project = await this.getProjectAndAssertOwnership(projectId, user);

    const nextTotal = dto.totalUnits ?? project.totalUnits;
    const nextAvailable = dto.availableUnits ?? project.availableUnits;
    const unitsCheck = validateUnitCounts(nextTotal, nextAvailable);
    if (!unitsCheck.valid) {
      throw new BadRequestException(unitsCheck.reason);
    }

    if (
      dto.status &&
      !isAllowedProjectStatusTransition(project.status, dto.status, user.role)
    ) {
      throw new BadRequestException(
        `Invalid project status transition from ${project.status} to ${dto.status}.`,
      );
    }

    const data: Prisma.DevelopmentProjectUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.location !== undefined) data.location = dto.location.trim();
    if (dto.city !== undefined) data.city = dto.city.trim();
    if (dto.district !== undefined) data.district = dto.district.trim();
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.totalUnits !== undefined) data.totalUnits = dto.totalUnits;
    if (dto.availableUnits !== undefined) data.availableUnits = dto.availableUnits;
    if (dto.startingPrice !== undefined) data.startingPrice = dto.startingPrice;
    if (dto.completionDate !== undefined) {
      data.completionDate = new Date(dto.completionDate);
    }
    if (user.role === 'ADMIN') {
      if (dto.isFeatured !== undefined) data.isFeatured = dto.isFeatured;
      if (dto.reviewNotes !== undefined) data.reviewNotes = dto.reviewNotes.trim();
    }

    const updated = await this.projectsRepo.update(projectId, data);
    return this.formatProject(updated);
  }

  async updateProjectStatus(
    projectId: string,
    user: AuthenticatedUser,
    dto: UpdateProjectStatusDto,
  ) {
    const project = await this.getProjectAndAssertOwnership(projectId, user);

    if (!isAllowedProjectStatusTransition(project.status, dto.status, user.role)) {
      throw new BadRequestException(
        `Invalid project status transition from ${project.status} to ${dto.status}.`,
      );
    }

    const data: Prisma.DevelopmentProjectUpdateInput = { status: dto.status };
    if (user.role === 'ADMIN' && dto.reviewNotes !== undefined) {
      data.reviewNotes = dto.reviewNotes.trim();
    }

    const updated = await this.projectsRepo.update(projectId, data);
    return this.formatProject(updated);
  }

  async deleteProject(projectId: string, user: AuthenticatedUser) {
    await this.getProjectAndAssertOwnership(projectId, user);
    await this.projectsRepo.delete(projectId);
    return { deleted: true, id: projectId };
  }

  async getProjectProperties(projectId: string, actor?: AuthenticatedUser) {
    const project = await this.projectsRepo.findById(projectId);
    if (!project) {
      throw new NotFoundException('Development project not found.');
    }

    const isOwnerOrAdmin =
      actor && canManageProject(actor.id, actor.role, project.developer.userId);
    if (!isPublicProjectStatus(project.status) && !isOwnerOrAdmin) {
      throw new NotFoundException('Development project not found.');
    }

    const items = await this.projectsRepo.listProjectProperties(projectId, !isOwnerOrAdmin);
    return items.map((p) => ({ ...p, price: Number(p.price) }));
  }

  async addPropertyToProject(
    projectId: string,
    user: AuthenticatedUser,
    dto: AddProjectPropertyDto,
  ) {
    const project = await this.getProjectAndAssertOwnership(projectId, user);

    if (dto.existingPropertyId) {
      const existing = await this.projectsRepo.findPropertyById(dto.existingPropertyId);
      if (!existing) {
        throw new NotFoundException('Property to link was not found.');
      }
      if (user.role !== 'ADMIN' && existing.ownerId !== user.id) {
        throw new ForbiddenException(
          'You can only link properties that you own to this project.',
        );
      }
      const linked = await this.projectsRepo.linkExistingProperty(existing.id, project.id);
      return { ...linked, price: Number(linked.price) };
    }

    if (!dto.title || !dto.type || !dto.price) {
      throw new BadRequestException(
        'title, type, and price are required when creating a new property inside a project.',
      );
    }

    const unitsCheck = validateUnitCounts(dto.totalUnits, dto.availableUnits);
    if (!unitsCheck.valid) {
      throw new BadRequestException(unitsCheck.reason);
    }

    const code = `UN-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
    const created = await this.projectsRepo.createPropertyInProject({
      code,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      type: dto.type,
      purpose: dto.purpose ?? 'SALE',
      status: user.role === 'ADMIN' ? (dto.status ?? PropertyStatus.DRAFT) : PropertyStatus.DRAFT,
      price: dto.price,
      areaSqm: dto.areaSqm,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      city: dto.city?.trim() || project.city,
      district: dto.district?.trim() || project.district,
      imageUrl: dto.imageUrl?.trim() || project.imageUrl,
      unitLabel: dto.unitLabel?.trim(),
      totalUnits: dto.totalUnits ?? 1,
      availableUnits: dto.availableUnits ?? 1,
      ownerId: user.id,
      projectId: project.id,
    });

    return { ...created, price: Number(created.price) };
  }

  async updateProjectProperty(
    projectId: string,
    propertyId: string,
    user: AuthenticatedUser,
    dto: UpdateProjectPropertyDto,
  ) {
    await this.getProjectAndAssertOwnership(projectId, user);
    const property = await this.projectsRepo.findPropertyById(propertyId);
    if (!property || property.projectId !== projectId) {
      throw new NotFoundException('Property not found in this project.');
    }

    const nextTotal = dto.totalUnits ?? property.totalUnits;
    const nextAvailable = dto.availableUnits ?? property.availableUnits;
    const unitsCheck = validateUnitCounts(nextTotal, nextAvailable);
    if (!unitsCheck.valid) {
      throw new BadRequestException(unitsCheck.reason);
    }

    const data: Prisma.PropertyUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.areaSqm !== undefined) data.areaSqm = dto.areaSqm;
    if (dto.bedrooms !== undefined) data.bedrooms = dto.bedrooms;
    if (dto.bathrooms !== undefined) data.bathrooms = dto.bathrooms;
    if (dto.unitLabel !== undefined) data.unitLabel = dto.unitLabel.trim();
    if (dto.totalUnits !== undefined) data.totalUnits = dto.totalUnits;
    if (dto.availableUnits !== undefined) data.availableUnits = dto.availableUnits;

    const updated = await this.projectsRepo.updateProjectProperty(propertyId, data);
    return { ...updated, price: Number(updated.price) };
  }

  async removePropertyFromProject(
    projectId: string,
    propertyId: string,
    user: AuthenticatedUser,
  ) {
    await this.getProjectAndAssertOwnership(projectId, user);
    const property = await this.projectsRepo.findPropertyById(propertyId);
    if (!property || property.projectId !== projectId) {
      throw new NotFoundException('Property not found in this project.');
    }

    await this.projectsRepo.unlinkPropertyFromProject(propertyId);
    return { unlinked: true, projectId, propertyId };
  }

  async getProjectInquiries(projectId: string, user: AuthenticatedUser) {
    await this.getProjectAndAssertOwnership(projectId, user);
    const inquiries = await this.projectsRepo.listProjectInquiries(projectId);
    return inquiries.map((inq) => ({
      ...inq,
      budget: inq.budget != null ? Number(inq.budget) : null,
      property: inq.property
        ? { ...inq.property, price: Number(inq.property.price) }
        : null,
    }));
  }
}
