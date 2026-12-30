import { BadRequestException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import { UsersService } from './users.service';

describe('UsersService (Admin safety guards)', () => {
  let service: UsersService;
  let prisma: {
    user: { findUnique: jest.Mock; update: jest.Mock };
    refreshToken: { updateMany: jest.Mock };
  };
  let auditLogs: { record: jest.Mock };

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn(), update: jest.fn() },
      refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
    };
    auditLogs = { record: jest.fn().mockResolvedValue(undefined) };

    service = new UsersService(
      prisma as unknown as PrismaService,
      auditLogs as unknown as AuditLogsService,
    );
  });

  it('prevents an admin from removing their own ADMIN role', async () => {
    await expect(
      service.updateRole('admin-1', { role: Role.BUYER_TENANT }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents an admin from suspending themselves', async () => {
    await expect(
      service.updateStatus('admin-1', { isActive: false }, 'admin-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('revokes refresh tokens and logs audit when suspending a user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u-1', is_active: true });
    prisma.user.update.mockResolvedValue({
      id: 'u-1',
      email: 'u@example.com',
      full_name: 'User One',
      phone: null,
      role: Role.BUYER_TENANT,
      is_active: false,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await service.updateStatus('u-1', { isActive: false }, 'admin-1');

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { user_id: 'u-1', revoked_at: null },
      data: { revoked_at: expect.any(Date) },
    });
    expect(auditLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'USER_STATUS_UPDATED',
        entityId: 'u-1',
      }),
    );
  });
});
