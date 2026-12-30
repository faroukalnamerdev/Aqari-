import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { DashboardController } from './presentation/dashboard.controller';
import { DashboardService } from './application/dashboard.service';

@Module({
  imports: [AuditLogsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
