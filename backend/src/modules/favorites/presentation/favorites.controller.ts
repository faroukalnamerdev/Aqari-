import { Controller } from '@nestjs/common';
import { FavoritesService } from '../application/favorites.service';

/**
 * Presentation Layer (favorites)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/favorites with JwtAuthGuard/RolesGuard as required.
 */
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}
}
