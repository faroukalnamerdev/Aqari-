import { Controller } from '@nestjs/common';
import { ReportsService } from '../application/reports.service';

/**
 * Presentation Layer (reports)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/reports with JwtAuthGuard/RolesGuard as required.
 */
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}
}
