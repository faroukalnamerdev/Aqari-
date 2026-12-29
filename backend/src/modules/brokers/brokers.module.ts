import { Module } from '@nestjs/common';
import { BrokersController } from './presentation/brokers.controller';
import { BrokersService } from './application/brokers.service';
import { BrokersRepository } from './infrastructure/repositories';
import { BrokerOwnershipGuard } from './presentation/guards/broker-ownership.guard';

@Module({
  controllers: [BrokersController],
  providers: [BrokersService, BrokersRepository, BrokerOwnershipGuard],
  exports: [BrokersService, BrokersRepository],
})
export class BrokersModule {}
