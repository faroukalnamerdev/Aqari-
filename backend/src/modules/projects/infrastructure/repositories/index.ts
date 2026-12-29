import { Injectable } from '@nestjs/common';
import { Prisma, ProjectStatus, PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { ProjectsQueryDto } from '../../application/dto';
import { expandProjectStatusGroup, PUBLIC_PROJECT_STATUSES } from '../../domain/rules';

@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.developmentProject.findUnique({
      where: { id },
      include: {
        developer: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
        _count: {
          select: { properties: true, inquiries: true },
        },
      },
    });
  }

  async listPublic(query: ProjectsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.DevelopmentProjectWhereInput = {
      status: { in: [...PUBLIC_PROJECT_STATUSES] as ProjectStatus[] },
    };

    if (query.developerId) {
      where.developerId = query.developerId;
    }

    if (query.city?.trim()) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { location: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { district: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.developmentProject.findMany({
        where,
        include: {
          developer: {
            select: { id: true, companyName: true, companyLogo: true, approvalStatus: true },
          },
          _count: { select: { properties: true, inquiries: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.developmentProject.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async listByDeveloper(developerId: string, query: ProjectsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.DevelopmentProjectWhereInput = { developerId };

    const statuses = expandProjectStatusGroup(query.status);
    if (statuses) {
      const valid = statuses.filter((s) =>
        Object.values(ProjectStatus).includes(s as ProjectStatus),
      ) as ProjectStatus[];
      if (valid.length > 0) {
        where.status = { in: valid };
      }
    }

    if (query.city?.trim()) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { location: { contains: term, mode: 'insensitive' } },
        { district: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.developmentProject.findMany({
        where,
        include: {
          _count: { select: { properties: true, inquiries: true } },
          properties: {
            select: { id: true, status: true, availableUnits: true, totalUnits: true },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.developmentProject.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  create(data: Prisma.DevelopmentProjectUncheckedCreateInput) {
    return this.prisma.developmentProject.create({
      data,
      include: {
        developer: {
          include: { user: { select: { id: true, fullName: true, email: true } } },
        },
        _count: { select: { properties: true, inquiries: true } },
      },
    });
  }

  update(id: string, data: Prisma.DevelopmentProjectUpdateInput) {
    return this.prisma.developmentProject.update({
      where: { id },
      data,
      include: {
        developer: {
          include: { user: { select: { id: true, fullName: true, email: true } } },
        },
        _count: { select: { properties: true, inquiries: true } },
      },
    });
  }

  delete(id: string) {
    return this.prisma.developmentProject.delete({ where: { id } });
  }

  listProjectProperties(projectId: string, onlyPublished: boolean) {
    return this.prisma.property.findMany({
      where: {
        projectId,
        ...(onlyPublished ? { status: PropertyStatus.PUBLISHED } : {}),
      },
      include: {
        _count: { select: { inquiries: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  findPropertyById(propertyId: string) {
    return this.prisma.property.findUnique({ where: { id: propertyId } });
  }

  createPropertyInProject(data: Prisma.PropertyUncheckedCreateInput) {
    return this.prisma.property.create({
      data,
      include: { _count: { select: { inquiries: true } } },
    });
  }

  linkExistingProperty(propertyId: string, projectId: string) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data: { projectId },
      include: { _count: { select: { inquiries: true } } },
    });
  }

  updateProjectProperty(propertyId: string, data: Prisma.PropertyUpdateInput) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data,
      include: { _count: { select: { inquiries: true } } },
    });
  }

  unlinkPropertyFromProject(propertyId: string) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data: { projectId: null },
    });
  }

  listProjectInquiries(projectId: string) {
    return this.prisma.inquiry.findMany({
      where: {
        OR: [{ projectId }, { property: { projectId } }],
      },
      include: {
        property: { select: { id: true, code: true, title: true, unitLabel: true, price: true } },
        project: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
