import { Module } from '@nestjs/common';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { AiAdapterModule } from './infrastructure/ai-adapter/ai-adapter.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { InquiriesModule } from './modules/inquiries/inquiries.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { BrokersModule } from './modules/brokers/brokers.module';
import { DevelopersModule } from './modules/developers/developers.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { AiValuationModule } from './modules/ai-valuation/ai-valuation.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';

@Module({
  imports: [
    PrismaModule,
    StorageModule,
    AiAdapterModule,
    AuthModule,
    UsersModule,
    PropertiesModule,
    InquiriesModule,
    FavoritesModule,
    BrokersModule,
    DevelopersModule,
    ProjectsModule,
    AiValuationModule,
    ReportsModule,
    AuditLogsModule,
    DashboardModule,
  ],
})
export class AppModule {}
