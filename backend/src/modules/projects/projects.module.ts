import { Module } from '@nestjs/common';
import { DevelopersModule } from '../developers/developers.module';
import { ProjectsController } from './presentation/projects.controller';
import { ProjectsService } from './application/projects.service';
import { ProjectsRepository } from './infrastructure/repositories';
import { ProjectOwnershipGuard } from './presentation/guards/project-ownership.guard';

@Module({
  imports: [DevelopersModule],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectsRepository, ProjectOwnershipGuard],
  exports: [ProjectsService, ProjectsRepository],
})
export class ProjectsModule {}
