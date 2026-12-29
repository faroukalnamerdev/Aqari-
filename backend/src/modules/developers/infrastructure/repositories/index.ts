import { Injectable } from '@nestjs/common';
import { ApprovalStatus, InquiryStatus, Prisma, ProjectStatus, PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { DeveloperDirectoryQueryDto, DeveloperInquiriesQueryDto } from '../../application/dto';

@Injectable()
export class DevelopersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string) {
    return this.prisma.developerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  }

  findById(id: string) {
    return this.prisma.developerProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  }

  async createDefaultProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { fullName: true, email: true, phone: true, avatarUrl: true },
    });

    return this.prisma.developerProfile.create({
      data: {
        userId,
        companyName: user?.fullName || 'مطور عقاري جديد',
        contactEmail: user?.email,
        contactPhone: user?.phone,
        companyLogo: user?.avatarUrl,
        approvalStatus: ApprovalStatus.PENDING,
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  }

  updateProfile(id: string, data: Prisma.DeveloperProfileUpdateInput) {
    return this.prisma.developerProfile.update({
      where: { id },
      data,
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  }

  async listDirectory(query: DeveloperDirectoryQueryDto, includeAllStatuses: boolean) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.DeveloperProfileWhereInput = {};

    if (!includeAllStatuses) {
      where.approvalStatus = ApprovalStatus.APPROVED;
    } else if (query.approvalStatus) {
      where.approvalStatus = query.approvalStatus;
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { companyName: { contains: term, mode: 'insensitive' } },
        { companyDescription: { contains: term, mode: 'insensitive' } },
        { address: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.developerProfile.findMany({
        where,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          _count: { select: { projects: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.developerProfile.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getDashboardMetrics(developerId: string) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const inquiryWhere: Prisma.InquiryWhereInput = {
      OR: [
        { project: { developerId } },
        { property: { project: { developerId } } },
      ],
    };

    const [
      totalProjects,
      activeProjects,
      underConstructionProjects,
      projectAgg,
      totalProperties,
      publishedProperties,
      totalInquiries,
      todayInquiries,
      responseTimes,
    ] = await Promise.all([
      this.prisma.developmentProject.count({
        where: { developerId, status: { not: ProjectStatus.ARCHIVED } },
      }),
      this.prisma.developmentProject.count({
        where: {
          developerId,
          status: { in: [ProjectStatus.ACTIVE, ProjectStatus.READY, ProjectStatus.UNDER_CONSTRUCTION] },
        },
      }),
      this.prisma.developmentProject.count({
        where: { developerId, status: ProjectStatus.UNDER_CONSTRUCTION },
      }),
      this.prisma.developmentProject.aggregate({
        where: { developerId, status: { not: ProjectStatus.ARCHIVED } },
        _sum: { totalUnits: true, availableUnits: true },
      }),
      this.prisma.property.count({
        where: { project: { developerId }, status: { not: PropertyStatus.ARCHIVED } },
      }),
      this.prisma.property.count({
        where: { project: { developerId }, status: PropertyStatus.PUBLISHED },
      }),
      this.prisma.inquiry.count({ where: inquiryWhere }),
      this.prisma.inquiry.count({
        where: { ...inquiryWhere, createdAt: { gte: startOfToday } },
      }),
      this.prisma.inquiry.findMany({
        where: { ...inquiryWhere, responseMinutes: { not: null } },
        select: { responseMinutes: true },
        take: 100,
      }),
    ]);

    const demandByDistrict = await this.prisma.developmentProject.findMany({
      where: { developerId, status: { not: ProjectStatus.ARCHIVED } },
      select: {
        id: true,
        name: true,
        city: true,
        district: true,
        _count: { select: { inquiries: true } },
      },
      orderBy: { inquiries: { _count: 'desc' } },
      take: 3,
    });

    return {
      totalProjects,
      activeProjects,
      underConstructionProjects,
      totalProperties,
      totalUnits: projectAgg._sum.totalUnits ?? 0,
      availableUnits: projectAgg._sum.availableUnits ?? 0,
      publishedProperties,
      totalInquiries,
      todayInquiries,
      responseMinutesList: responseTimes.map((r) => r.responseMinutes),
      demandByDistrict,
    };
  }

  async listInquiries(developerId: string, query: DeveloperInquiriesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.InquiryWhereInput = {
      OR: [
        { project: { developerId } },
        { property: { project: { developerId } } },
      ],
    };

    if (query.projectId) {
      where.AND = [
        {
          OR: [
            { projectId: query.projectId },
            { property: { projectId: query.projectId } },
          ],
        },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { clientName: { contains: term, mode: 'insensitive' } },
            { message: { contains: term, mode: 'insensitive' } },
            { project: { name: { contains: term, mode: 'insensitive' } } },
            { property: { title: { contains: term, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.inquiry.findMany({
        where,
        include: {
          project: { select: { id: true, code: true, name: true, city: true, district: true } },
          property: { select: { id: true, code: true, title: true, unitLabel: true, price: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  findInquiryById(inquiryId: string) {
    return this.prisma.inquiry.findUnique({
      where: { id: inquiryId },
      include: {
        project: {
          include: { developer: { select: { id: true, userId: true } } },
        },
        property: {
          include: {
            project: {
              include: { developer: { select: { id: true, userId: true } } },
            },
          },
        },
      },
    });
  }

  updateInquiryStatus(inquiryId: string, status: InquiryStatus) {
    return this.prisma.inquiry.update({
      where: { id: inquiryId },
      data: {
        status,
        respondedAt: status !== InquiryStatus.NEW ? new Date() : undefined,
      },
      include: {
        project: { select: { id: true, code: true, name: true, city: true, district: true } },
        property: { select: { id: true, code: true, title: true, unitLabel: true, price: true } },
      },
    });
  }
}
