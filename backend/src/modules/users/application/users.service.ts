import { Injectable } from '@nestjs/common';

/**
 * Application Layer (users)
 * Responsibilities: Application services, orchestration, use cases, DTO validation contracts.
 * TODO: Coordinate domain rules and repository interfaces without leaking HTTP/ORM details.
 */
@Injectable()
export class UsersService {
  // TODO: Implement application use cases.
}

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}
