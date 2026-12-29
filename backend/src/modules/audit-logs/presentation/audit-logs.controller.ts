import { Controller } from '@nestjs/common';
import { AuditLogsService } from '../application/audit-logs.service';

/**
 * Presentation Layer (audit-logs)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/audit-logs with JwtAuthGuard/RolesGuard as required.
 */
@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}
}
