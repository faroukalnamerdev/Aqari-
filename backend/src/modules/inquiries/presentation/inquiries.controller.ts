import { Controller } from '@nestjs/common';
import { InquiriesService } from '../application/inquiries.service';

/**
 * Presentation Layer (inquiries)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/inquiries with JwtAuthGuard/RolesGuard as required.
 */
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}
}
