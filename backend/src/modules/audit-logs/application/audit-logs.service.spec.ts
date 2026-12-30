import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuditLogsService } from './audit-logs.service';

describe('AuditLogsService', () => {
  it('redacts sensitive metadata fields before persisting', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'log-1' });
    const service = new AuditLogsService({
      auditLog: { create },
    } as unknown as PrismaService);

    await service.record({
      actorId: 'admin-1',
      action: 'TEST_ACTION',
      entityType: 'User',
      entityId: 'user-1',
      metadata: {
        role: 'BUYER_TENANT',
        password: 'plaintext-should-never-be-saved',
        refreshToken: 'secret-token',
      },
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        admin_id: 'admin-1',
        target_entity: 'User',
        target_id: 'user-1',
        metadata_json: {
          role: 'BUYER_TENANT',
          password: '[REDACTED]',
          refreshToken: '[REDACTED]',
        },
      }),
    });
  });
});
