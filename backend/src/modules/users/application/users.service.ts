import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { buildPaginationMeta, PaginatedResult } from '../../../common/dto/pagination.dto';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import {
  QueryUsersDto,
  UpdateProfileDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
} from './dto/users.dto';

// Never include password_hash in select projections
export const SAFE_USER_SELECT = {
  id: true,
  email: true,
  full_name: true,
  phone: true,
  role: true,
  is_active: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.UserSelect;

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function mapSafeUser(user: {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: Role;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  _count?: {
    properties: number;
    reports: number;
    complaints: number;
  };
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    phone: user.phone,
    role: user.role,
    isActive: user.is_active,
    status: user.is_active ? 'ACTIVE' : 'SUSPENDED',
    lastLoginAt: null,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    ...(user._count
      ? {
          _count: {
            ownedProperties: user._count.properties,
            submittedReports: user._count.reports,
            submittedComplaints: user._count.complaints,
          },
        }
      : {}),
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return mapSafeUser(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { full_name: dto.fullName.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
      },
      select: SAFE_USER_SELECT,
    });
    return mapSafeUser(updated);
  }

  async findByEmailWithPassword(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findActiveById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
    return user ? mapSafeUser(user) : null;
  }

  async findAll(query: QueryUsersDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.UserWhereInput = {};

    if (query.role) {
      where.role = query.role;
    }
    if (query.isActive !== undefined) {
      where.is_active = query.isActive;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { full_name: { contains: term, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        select: SAFE_USER_SELECT,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: items.map(mapSafeUser),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...SAFE_USER_SELECT,
        _count: {
          select: {
            properties: true,
            reports: true,
            complaints: true,
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return mapSafeUser(user);
  }

  async updateRole(
    id: string,
    dto: UpdateUserRoleDto,
    actorId: string,
    meta?: RequestMeta,
  ) {
    if (id === actorId && dto.role !== Role.ADMIN) {
      throw new BadRequestException('Administrators cannot remove their own ADMIN role');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { role: dto.role },
      select: SAFE_USER_SELECT,
    });

    await this.auditLogs.record({
      actorId,
      action: 'USER_ROLE_UPDATED',
      entityType: 'User',
      entityId: id,
      metadata: { previousRole: existing.role, newRole: dto.role },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapSafeUser(updated);
  }

  async updateStatus(
    id: string,
    dto: UpdateUserStatusDto,
    actorId: string,
    meta?: RequestMeta,
  ) {
    if (id === actorId && !dto.isActive) {
      throw new BadRequestException('Administrators cannot suspend their own account');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, is_active: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { is_active: dto.isActive },
      select: SAFE_USER_SELECT,
    });

    if (!dto.isActive) {
      await this.prisma.refreshToken.updateMany({
        where: { user_id: id, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }

    await this.auditLogs.record({
      actorId,
      action: 'USER_STATUS_UPDATED',
      entityType: 'User',
      entityId: id,
      metadata: { previousIsActive: existing.is_active, newIsActive: dto.isActive },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapSafeUser(updated);
  }
}
