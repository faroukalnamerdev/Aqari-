import { Controller } from '@nestjs/common';
import { AiValuationService } from '../application/ai-valuation.service';

/**
 * Presentation Layer (ai-valuation)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/ai-valuation with JwtAuthGuard/RolesGuard as required.
 */
@Controller('ai-valuation')
export class AiValuationController {
  constructor(private readonly aiValuationService: AiValuationService) {}
}
