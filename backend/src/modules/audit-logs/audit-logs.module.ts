import { Module } from '@nestjs/common';
import { AuditLogsController } from './presentation/audit-logs.controller';
import { AuditLogsService } from './application/audit-logs.service';

@Module({
  controllers: [AuditLogsController],
  providers: [AuditLogsService],
  exports: [AuditLogsService],
})
export class AuditLogsModule {}
