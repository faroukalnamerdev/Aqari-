import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { buildPaginationMeta, PaginatedResult } from '../../../common/dto/pagination.dto';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';

export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'newpassword',
  'currentpassword',
  'token',
  'accesstoken',
  'refreshtoken',
  'resettoken',
  'secret',
  'authorization',
]);

function sanitizeMetadata(
  metadata?: Record<string, unknown>,
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = '[REDACTED]';
    } else if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as Prisma.InputJsonValue;
}

export function mapAuditLogResponse(log: {
  id: string;
  admin_id: string;
  action: string;
  target_entity: string;
  target_id: string;
  metadata_json: Prisma.JsonValue | null;
  created_at: Date;
  admin?: { id: string; email: string; full_name: string; role: string } | null;
}) {
  return {
    id: log.id,
    actorId: log.admin_id,
    action: log.action,
    entityType: log.target_entity,
    entityId: log.target_id,
    metadata: log.metadata_json,
    ipAddress: null,
    userAgent: null,
    createdAt: log.created_at,
    actor: log.admin
      ? {
          id: log.admin.id,
          email: log.admin.email,
          fullName: log.admin.full_name,
          role: log.admin.role,
        }
      : null,
  };
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditLogInput): Promise<void> {
    if (!input.actorId) {
      return;
    }
    try {
      await this.prisma.auditLog.create({
        data: {
          admin_id: input.actorId,
          action: input.action,
          target_entity: input.entityType,
          target_id: input.entityId ?? 'system',
          metadata_json: sanitizeMetadata(input.metadata),
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to write audit log (${input.action} on ${input.entityType}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async findAll(query: QueryAuditLogsDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.AuditLogWhereInput = {};

    if (query.actorId) {
      where.admin_id = query.actorId;
    }
    if (query.action) {
      where.action = { contains: query.action, mode: 'insensitive' };
    }
    if (query.entityType) {
      where.target_entity = { contains: query.entityType, mode: 'insensitive' };
    }
    if (query.entityId) {
      where.target_id = query.entityId;
    }
    if (query.from || query.to) {
      where.created_at = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          admin: {
            select: { id: true, email: true, full_name: true, role: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items: items.map(mapAuditLogResponse),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async findById(id: string) {
    const log = await this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        admin: {
          select: { id: true, email: true, full_name: true, role: true },
        },
      },
    });
    if (!log) {
      throw new NotFoundException('Audit log entry not found');
    }
    return mapAuditLogResponse(log);
  }
}
