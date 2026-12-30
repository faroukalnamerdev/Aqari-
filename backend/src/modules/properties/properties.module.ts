import { Module } from '@nestjs/common';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { PropertiesController } from './presentation/properties.controller';
import { PropertiesService } from './application/properties.service';

@Module({
  imports: [AuditLogsModule],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
