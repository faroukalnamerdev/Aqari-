import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ComplaintStatus,
  Prisma,
  PropertyStatus,
  ReportStatus,
  Role,
} from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { buildPaginationMeta, PaginatedResult } from '../../../common/dto/pagination.dto';
import {
  AuditLogsService,
  mapAuditLogResponse,
} from '../../audit-logs/application/audit-logs.service';
import { RequestMeta } from '../../users/application/users.service';
import {
  ModeratePropertyDto,
  QueryAdminPropertiesDto,
  UpdateSystemSettingDto,
} from './dto/dashboard.dto';

function readCount(count: unknown): number {
  if (count && typeof count === 'object' && '_all' in count) {
    const value = (count as { _all?: number })._all;
    return typeof value === 'number' ? value : 0;
  }
  return 0;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getSummaryForRole(role: Role) {
    if (role === Role.ADMIN) {
      return this.getAdminStatistics();
    }
    return {
      role,
      message: 'Role-specific dashboard metrics are owned by respective feature modules.',
    };
  }

  async getAdminStatistics() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsersLast7Days,
      usersByRoleRaw,
      usersActiveCount,
      usersInactiveCount,
      totalProperties,
      propertiesByStatusRaw,
      totalReports,
      openReports,
      totalComplaints,
      openComplaints,
      recentAuditLogsRaw,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { created_at: { gte: sevenDaysAgo } } }),
      this.prisma.user.groupBy({
        by: ['role'],
        orderBy: { role: 'asc' },
        _count: { _all: true },
      }),
      this.prisma.user.count({ where: { is_active: true } }),
      this.prisma.user.count({ where: { is_active: false } }),
      this.prisma.property.count(),
      this.prisma.property.groupBy({
        by: ['status'],
        orderBy: { status: 'asc' },
        _count: { _all: true },
      }),
      this.prisma.report.count(),
      this.prisma.report.count({
        where: { status: ReportStatus.OPEN },
      }),
      this.prisma.complaint.count(),
      this.prisma.complaint.count({
        where: { status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS] } },
      }),
      this.prisma.auditLog.findMany({
        take: 10,
        orderBy: { created_at: 'desc' },
        include: {
          admin: { select: { id: true, full_name: true, email: true, role: true } },
        },
      }),
    ]);

    const usersByRole = Object.values(Role).reduce(
      (acc, r) => ({ ...acc, [r]: 0 }),
      {} as Record<Role, number>,
    );
    for (const row of usersByRoleRaw) {
      usersByRole[row.role] = readCount(row._count);
    }

    const propertiesByStatus = Object.values(PropertyStatus).reduce(
      (acc, s) => ({ ...acc, [s]: 0 }),
      {} as Record<PropertyStatus, number>,
    );
    for (const row of propertiesByStatusRaw) {
      propertiesByStatus[row.status] = readCount(row._count);
    }

    return {
      users: {
        total: totalUsers,
        newLast7Days: newUsersLast7Days,
        byRole: usersByRole,
        byStatus: {
          ACTIVE: usersActiveCount,
          SUSPENDED: usersInactiveCount,
        },
      },
      properties: {
        total: totalProperties,
        pendingReview: propertiesByStatus[PropertyStatus.PENDING],
        approved: propertiesByStatus[PropertyStatus.PUBLISHED],
        rejected: propertiesByStatus[PropertyStatus.REJECTED],
        byStatus: propertiesByStatus,
      },
      reports: {
        total: totalReports,
        open: openReports,
      },
      complaints: {
        total: totalComplaints,
        open: openComplaints,
      },
      recentAuditLogs: recentAuditLogsRaw.map(mapAuditLogResponse),
    };
  }

  async findPropertiesForModeration(
    query: QueryAdminPropertiesDto,
  ): Promise<PaginatedResult<unknown>> {
    const where: Prisma.PropertyWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { location_city: { contains: term, mode: 'insensitive' } },
        { owner: { email: { contains: term, mode: 'insensitive' } } },
        { owner: { full_name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          owner: { select: { id: true, full_name: true, email: true, role: true } },
          _count: { select: { reports: true } },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items: items.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        city: p.location_city,
        price: p.price.toString(),
        status: p.status,
        moderationNote: null,
        ownerId: p.owner_id,
        moderatedById: null,
        moderatedAt: null,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
        owner: {
          id: p.owner.id,
          fullName: p.owner.full_name,
          email: p.owner.email,
          role: p.owner.role,
        },
        moderatedBy: null,
        _count: p._count,
      })),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async moderateProperty(
    id: string,
    dto: ModeratePropertyDto,
    actorId: string,
    meta?: RequestMeta,
  ) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true, status: true, title: true },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: { status: dto.status },
      include: {
        owner: { select: { id: true, full_name: true, email: true, role: true } },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'PROPERTY_MODERATED',
      entityType: 'Property',
      entityId: id,
      metadata: {
        title: existing.title,
        previousStatus: existing.status,
        newStatus: dto.status,
        ...(dto.moderationNote ? { moderationNote: dto.moderationNote.trim() } : {}),
      },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      id: updated.id,
      title: updated.title,
      description: updated.description,
      city: updated.location_city,
      price: updated.price.toString(),
      status: updated.status,
      moderationNote: dto.moderationNote?.trim() || null,
      ownerId: updated.owner_id,
      moderatedById: actorId,
      moderatedAt: new Date(),
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
      owner: {
        id: updated.owner.id,
        fullName: updated.owner.full_name,
        email: updated.owner.email,
        role: updated.owner.role,
      },
      moderatedBy: null,
    };
  }

  async getSettings() {
    const rows = await this.prisma.systemSetting.findMany({
      orderBy: { key: 'asc' },
      include: {
        updated_by: { select: { id: true, full_name: true, email: true } },
      },
    });
    return rows.map((s) => ({
      key: s.key,
      value: s.value,
      description: s.description,
      updatedById: s.updated_by_id,
      updatedAt: s.updated_at,
      updatedBy: s.updated_by
        ? { id: s.updated_by.id, fullName: s.updated_by.full_name, email: s.updated_by.email }
        : null,
    }));
  }

  async updateSetting(
    key: string,
    dto: UpdateSystemSettingDto,
    actorId: string,
    meta?: RequestMeta,
  ) {
    const updated = await this.prisma.systemSetting.upsert({
      where: { key },
      create: {
        key,
        value: dto.value as Prisma.InputJsonValue,
        description: dto.description?.trim() || null,
        updated_by_id: actorId,
      },
      update: {
        value: dto.value as Prisma.InputJsonValue,
        ...(dto.description !== undefined ? { description: dto.description.trim() || null } : {}),
        updated_by_id: actorId,
      },
      include: {
        updated_by: { select: { id: true, full_name: true, email: true } },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: key,
      metadata: { key, value: dto.value },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      key: updated.key,
      value: updated.value,
      description: updated.description,
      updatedById: updated.updated_by_id,
      updatedAt: updated.updated_at,
      updatedBy: updated.updated_by
        ? {
            id: updated.updated_by.id,
            fullName: updated.updated_by.full_name,
            email: updated.updated_by.email,
          }
        : null,
    };
  }
}
