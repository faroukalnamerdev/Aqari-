import { Module } from '@nestjs/common';
import { BrokersController } from './presentation/brokers.controller';
import { BrokersService } from './application/brokers.service';

@Module({
  controllers: [BrokersController],
  providers: [BrokersService],
  exports: [BrokersService],
})
export class BrokersModule {}
