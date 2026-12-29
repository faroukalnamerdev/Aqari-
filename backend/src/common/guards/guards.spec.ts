import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

function createMockContext(headers: Record<string, string> = {}, user?: unknown): ExecutionContext {
  const request: Record<string, unknown> = { headers, user };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const secret = 'test-access-secret-12345';
  const jwtService = new JwtService({ secret });
  const guard = new JwtAuthGuard();

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = secret;
  });

  afterAll(() => {
    delete process.env.JWT_ACCESS_SECRET;
  });

  it('rejects requests without an Authorization header', () => {
    expect(() => guard.canActivate(createMockContext())).toThrow(UnauthorizedException);
  });

  it('rejects malformed or invalid tokens', () => {
    expect(() =>
      guard.canActivate(createMockContext({ authorization: 'Bearer invalid.jwt.token' })),
    ).toThrow(UnauthorizedException);
  });

  it('attaches authenticated user claims for valid JWT tokens', () => {
    const token = jwtService.sign({
      sub: 'user-1',
      email: 'broker@aqari.local',
      role: 'BROKER',
      fullName: 'Test Broker',
    });
    const ctx = createMockContext({ authorization: `Bearer ${token}` });
    expect(guard.canActivate(ctx)).toBe(true);
    const req = ctx.switchToHttp().getRequest<{ user: { id: string; role: string } }>();
    expect(req.user.id).toBe('user-1');
    expect(req.user.role).toBe('BROKER');
  });

  it('fails closed when JWT_ACCESS_SECRET is missing', () => {
    delete process.env.JWT_ACCESS_SECRET;
    const token = jwtService.sign({ sub: 'user-1', role: 'BROKER' });
    expect(() =>
      guard.canActivate(createMockContext({ authorization: `Bearer ${token}` })),
    ).toThrow(UnauthorizedException);
  });
});

describe('RolesGuard', () => {
  it('allows access when no roles metadata is defined', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createMockContext())).toBe(true);
  });

  it('denies access when user role does not match required roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['DEVELOPER', 'ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() =>
      guard.canActivate(createMockContext({}, { id: 'u-1', role: 'BROKER' })),
    ).toThrow(ForbiddenException);
  });

  it('allows access when user role matches required roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['BROKER', 'ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createMockContext({}, { id: 'u-1', role: 'BROKER' }))).toBe(true);
  });
});
