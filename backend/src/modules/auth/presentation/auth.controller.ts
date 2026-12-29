import { Controller } from '@nestjs/common';
import { AuthService } from '../application/auth.service';

/**
 * Presentation Layer (auth)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/auth with JwtAuthGuard/RolesGuard as required.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
}
