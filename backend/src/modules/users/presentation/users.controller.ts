import { Controller } from '@nestjs/common';
import { UsersService } from '../application/users.service';

/**
 * Presentation Layer (users)
 * Responsibilities: Controllers, Routes, Module Guards, Decorators, Exception Filters.
 * TODO: Bind REST endpoints under /api/v1/users with JwtAuthGuard/RolesGuard as required.
 */
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
}
