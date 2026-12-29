import { Controller } from '@nestjs/common';
import { DashboardService } from '../application/dashboard.service';

/**
 * Presentation Layer (dashboard)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/dashboard with JwtAuthGuard/RolesGuard as required.
 */
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}
}
