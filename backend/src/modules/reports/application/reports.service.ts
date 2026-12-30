import { Injectable, NotFoundException } from '@nestjs/common';
import { ComplaintStatus, Prisma, ReportStatus } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { buildPaginationMeta, PaginatedResult } from '../../../common/dto/pagination.dto';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import { RequestMeta } from '../../users/application/users.service';
import {
  CreateComplaintDto,
  CreateReportDto,
  QueryComplaintsDto,
  QueryReportsDto,
  UpdateComplaintDto,
  UpdateReportDto,
} from './dto/reports.dto';

function mapReport(report: {
  id: string;
  property_id: string;
  reporter_id: string;
  reason: string;
  status: ReportStatus;
  created_at: Date;
  property?: { id: string; title: string; location_city?: string; status: string; owner_id?: string };
  reporter?: { id: string; full_name: string; email: string; role?: string };
}) {
  return {
    id: report.id,
    propertyId: report.property_id,
    reporterId: report.reporter_id,
    reason: report.reason,
    details: null,
    status: report.status,
    resolutionNote: null,
    resolvedById: null,
    resolvedAt: null,
    createdAt: report.created_at,
    property: report.property
      ? {
          id: report.property.id,
          title: report.property.title,
          city: report.property.location_city ?? null,
          status: report.property.status,
          ...(report.property.owner_id ? { ownerId: report.property.owner_id } : {}),
        }
      : undefined,
    reporter: report.reporter
      ? {
          id: report.reporter.id,
          fullName: report.reporter.full_name,
          email: report.reporter.email,
          ...(report.reporter.role ? { role: report.reporter.role } : {}),
        }
      : undefined,
    resolvedBy: null,
  };
}

function mapComplaint(c: {
  id: string;
  user_id: string;
  subject: string;
  description: string;
  category: string | null;
  status: ComplaintStatus;
  resolution_note: string | null;
  resolved_by_id: string | null;
  resolved_at: Date | null;
  created_at: Date;
  updated_at: Date;
  user?: { id: string; full_name: string; email: string; role: string };
  resolved_by?: { id: string; full_name: string; email: string } | null;
}) {
  return {
    id: c.id,
    userId: c.user_id,
    subject: c.subject,
    description: c.description,
    category: c.category,
    status: c.status,
    resolutionNote: c.resolution_note,
    resolvedById: c.resolved_by_id,
    resolvedAt: c.resolved_at,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    user: c.user
      ? { id: c.user.id, fullName: c.user.full_name, email: c.user.email, role: c.user.role }
      : undefined,
    resolvedBy: c.resolved_by
      ? { id: c.resolved_by.id, fullName: c.resolved_by.full_name, email: c.resolved_by.email }
      : null,
  };
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async createReport(reporterId: string, dto: CreateReportDto, meta?: RequestMeta) {
    const property = await this.prisma.property.findUnique({
      where: { id: dto.propertyId },
      select: { id: true },
    });
    if (!property) {
      throw new NotFoundException('Reported property not found');
    }

    const report = await this.prisma.report.create({
      data: {
        property_id: dto.propertyId,
        reporter_id: reporterId,
        reason: dto.details?.trim() ? `${dto.reason.trim()} — ${dto.details.trim()}` : dto.reason.trim(),
        status: ReportStatus.OPEN,
      },
      include: {
        property: { select: { id: true, title: true, status: true, location_city: true } },
        reporter: { select: { id: true, full_name: true, email: true, role: true } },
      },
    });

    await this.auditLogs.record({
      actorId: reporterId,
      action: 'REPORT_CREATED',
      entityType: 'Report',
      entityId: report.id,
      metadata: { propertyId: dto.propertyId, reason: dto.reason.trim() },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapReport(report);
  }

  async findAllReports(query: QueryReportsDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ReportWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.propertyId) {
      where.property_id = query.propertyId;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { reason: { contains: term, mode: 'insensitive' } },
        { property: { title: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.report.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          property: { select: { id: true, title: true, location_city: true, status: true } },
          reporter: { select: { id: true, full_name: true, email: true, role: true } },
        },
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      items: items.map(mapReport),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async findReportById(id: string) {
    const report = await this.prisma.report.findUnique({
      where: { id },
      include: {
        property: {
          select: { id: true, title: true, location_city: true, status: true, owner_id: true },
        },
        reporter: { select: { id: true, full_name: true, email: true, role: true } },
      },
    });
    if (!report) {
      throw new NotFoundException('Report not found');
    }
    return mapReport(report);
  }

  async updateReport(id: string, dto: UpdateReportDto, actorId: string, meta?: RequestMeta) {
    const existing = await this.prisma.report.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException('Report not found');
    }

    const updated = await this.prisma.report.update({
      where: { id },
      data: {
        status: dto.status,
      },
      include: {
        property: { select: { id: true, title: true, location_city: true, status: true } },
        reporter: { select: { id: true, full_name: true, email: true, role: true } },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'REPORT_UPDATED',
      entityType: 'Report',
      entityId: id,
      metadata: {
        previousStatus: existing.status,
        newStatus: dto.status,
        ...(dto.resolutionNote ? { resolutionNote: dto.resolutionNote.trim() } : {}),
      },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapReport(updated);
  }

  async createComplaint(userId: string, dto: CreateComplaintDto, meta?: RequestMeta) {
    const complaint = await this.prisma.complaint.create({
      data: {
        user_id: userId,
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        category: dto.category?.trim() || null,
        status: ComplaintStatus.OPEN,
      },
      include: {
        user: { select: { id: true, full_name: true, email: true, role: true } },
      },
    });

    await this.auditLogs.record({
      actorId: userId,
      action: 'COMPLAINT_CREATED',
      entityType: 'Complaint',
      entityId: complaint.id,
      metadata: { category: complaint.category },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapComplaint(complaint);
  }

  async findAllComplaints(query: QueryComplaintsDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.ComplaintWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.category?.trim()) {
      where.category = { equals: query.category.trim(), mode: 'insensitive' };
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { subject: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.complaint.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          user: { select: { id: true, full_name: true, email: true, role: true } },
          resolved_by: { select: { id: true, full_name: true, email: true } },
        },
      }),
      this.prisma.complaint.count({ where }),
    ]);

    return {
      items: items.map(mapComplaint),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async findComplaintById(id: string) {
    const complaint = await this.prisma.complaint.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, full_name: true, email: true, role: true } },
        resolved_by: { select: { id: true, full_name: true, email: true } },
      },
    });
    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }
    return mapComplaint(complaint);
  }

  async updateComplaint(
    id: string,
    dto: UpdateComplaintDto,
    actorId: string,
    meta?: RequestMeta,
  ) {
    const existing = await this.prisma.complaint.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException('Complaint not found');
    }

    const isFinal =
      dto.status === ComplaintStatus.RESOLVED || dto.status === ComplaintStatus.CLOSED;

    const updated = await this.prisma.complaint.update({
      where: { id },
      data: {
        status: dto.status,
        resolution_note: dto.resolutionNote?.trim() || null,
        resolved_by_id: isFinal ? actorId : null,
        resolved_at: isFinal ? new Date() : null,
      },
      include: {
        user: { select: { id: true, full_name: true, email: true, role: true } },
        resolved_by: { select: { id: true, full_name: true, email: true } },
      },
    });

    await this.auditLogs.record({
      actorId,
      action: 'COMPLAINT_UPDATED',
      entityType: 'Complaint',
      entityId: id,
      metadata: { previousStatus: existing.status, newStatus: dto.status },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapComplaint(updated);
  }
}
