import { Module } from '@nestjs/common';
import { DevelopersController } from './presentation/developers.controller';
import { DevelopersService } from './application/developers.service';
import { DevelopersRepository } from './infrastructure/repositories';
import { DeveloperOwnershipGuard } from './presentation/guards/developer-ownership.guard';

@Module({
  controllers: [DevelopersController],
  providers: [DevelopersService, DevelopersRepository, DeveloperOwnershipGuard],
  exports: [DevelopersService, DevelopersRepository],
})
export class DevelopersModule {}
