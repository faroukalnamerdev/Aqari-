import { Controller } from '@nestjs/common';
import { BrokersService } from '../application/brokers.service';

/**
 * Presentation Layer (brokers)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/brokers with JwtAuthGuard/RolesGuard as required.
 */
@Controller('brokers')
export class BrokersController {
  constructor(private readonly brokersService: BrokersService) {}
}
