import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

function createContext(user?: { role: Role; isActive: boolean }): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: jest.Mocked<Reflector>;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new RolesGuard(reflector);
  });

  it('allows access when no roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('rejects unauthenticated requests when roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.ADMIN]);
    expect(() => guard.canActivate(createContext())).toThrow(ForbiddenException);
  });

  it('rejects users without the required role', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.ADMIN]);
    expect(() =>
      guard.canActivate(createContext({ role: Role.BUYER_TENANT, isActive: true })),
    ).toThrow(ForbiddenException);
  });

  it('allows users with a matching required role', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.OWNER, Role.DEVELOPER, Role.ADMIN]);
    expect(
      guard.canActivate(createContext({ role: Role.DEVELOPER, isActive: true })),
    ).toBe(true);
  });
});
