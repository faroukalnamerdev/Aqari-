import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { hashToken } from '../../../common/utils/token.util';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import { UsersService } from '../../users/application/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    systemSetting: { findUnique: jest.Mock };
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    refreshToken: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
    passwordResetToken: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
    $transaction: jest.Mock;
  };
  let usersService: { findByEmailWithPassword: jest.Mock; getProfile: jest.Mock };
  let jwtService: { signAsync: jest.Mock; verifyAsync: jest.Mock };
  let configService: { get: jest.Mock };
  let auditLogs: { record: jest.Mock };

  beforeEach(() => {
    prisma = {
      systemSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      user: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
      refreshToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      passwordResetToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      $transaction: jest.fn().mockImplementation(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    usersService = {
      findByEmailWithPassword: jest.fn(),
      getProfile: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockImplementation(async (payload: { type: string }) =>
        `${payload.type}-jwt-token`,
      ),
      verifyAsync: jest.fn(),
    };
    configService = {
      get: jest.fn((key: string) => {
        const map: Record<string, string> = {
          JWT_ACCESS_SECRET: 'unit-test-access-secret',
          JWT_REFRESH_SECRET: 'unit-test-refresh-secret',
          JWT_ACCESS_EXPIRES_IN: '15m',
          JWT_REFRESH_EXPIRES_IN: '7d',
          PASSWORD_RESET_EXPIRES_MINUTES: '30',
        };
        return map[key];
      }),
    };
    auditLogs = { record: jest.fn().mockResolvedValue(undefined) };

    service = new AuthService(
      prisma as unknown as PrismaService,
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      auditLogs as unknown as AuditLogsService,
    );
  });

  it('strictly blocks ADMIN self-registration', async () => {
    await expect(
      service.register({
        fullName: 'Evil Admin',
        email: 'evil@example.com',
        password: 'StrongPassword1!',
        role: Role.ADMIN,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('hashes password and never stores plaintext on registration', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 'user-1',
      email: data.email,
      full_name: data.full_name,
      phone: data.phone,
      role: data.role,
      is_active: data.is_active,
      created_at: new Date(),
      updated_at: new Date(),
    }));

    const result = await service.register({
      fullName: 'Tariq Developer',
      email: 'TARIQ@EXAMPLE.COM',
      password: 'StrongPassword1!',
      role: Role.DEVELOPER,
    });

    const createCall = prisma.user.create.mock.calls[0][0];
    expect(createCall.data.email).toBe('tariq@example.com');
    expect(createCall.data.password_hash).not.toBe('StrongPassword1!');
    expect(await bcrypt.compare('StrongPassword1!', createCall.data.password_hash)).toBe(true);
    expect(result.accessToken).toBe('access-jwt-token');
    expect(result.refreshToken).toBe('refresh-jwt-token');
    expect(auditLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'AUTH_REGISTER', entityType: 'User' }),
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(
      service.register({
        fullName: 'Dup User',
        email: 'dup@example.com',
        password: 'StrongPassword1!',
        role: Role.BUYER_TENANT,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects login for suspended accounts', async () => {
    const hash = await bcrypt.hash('Password123!', 4);
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'user-2',
      email: 'blocked@example.com',
      password_hash: hash,
      full_name: 'Blocked',
      phone: null,
      role: Role.OWNER,
      is_active: false,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await expect(
      service.login({ email: 'blocked@example.com', password: 'Password123!' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects login with wrong password using generic UnauthorizedException', async () => {
    const hash = await bcrypt.hash('CorrectPassword!', 4);
    usersService.findByEmailWithPassword.mockResolvedValue({
      id: 'user-3',
      email: 'user@example.com',
      password_hash: hash,
      full_name: 'User',
      phone: null,
      role: Role.BUYER_TENANT,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await expect(
      service.login({ email: 'user@example.com', password: 'WrongPassword!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates refresh tokens on valid refresh', async () => {
    const oldToken = 'old-refresh-token-value';
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-4',
      email: 'broker@example.com',
      role: Role.BROKER,
      type: 'refresh',
    });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      token_hash: hashToken(oldToken),
      revoked_at: null,
      expires_at: new Date(Date.now() + 60_000),
      user: {
        id: 'user-4',
        email: 'broker@example.com',
        full_name: 'Broker',
        phone: null,
        role: Role.BROKER,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    });

    const result = await service.refresh({ refreshToken: oldToken });

    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: 'rt-1' },
      data: { revoked_at: expect.any(Date) },
    });
    expect(prisma.refreshToken.create).toHaveBeenCalled();
    expect(result.accessToken).toBe('access-jwt-token');
  });

  it('returns non-enumerating response on forgotPassword for unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const result = await service.forgotPassword({ email: 'missing@example.com' });
    expect(result.message).toContain('If an account matches');
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
  });

  it('rejects expired password reset token', async () => {
    prisma.passwordResetToken.findUnique.mockResolvedValue({
      id: 'reset-1',
      user_id: 'user-5',
      used_at: null,
      expires_at: new Date(Date.now() - 1000),
    });

    await expect(
      service.resetPassword({
        token: 'a'.repeat(32),
        newPassword: 'NewStrongPassword1!',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
