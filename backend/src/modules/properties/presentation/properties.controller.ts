import { Controller } from '@nestjs/common';
import { PropertiesService } from '../application/properties.service';

/**
 * Presentation Layer (properties)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/properties with JwtAuthGuard/RolesGuard as required.
 */
@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}
}
