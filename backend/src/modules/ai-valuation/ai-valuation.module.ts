import { Module } from '@nestjs/common';
import { AiValuationController } from './presentation/ai-valuation.controller';
import { AiValuationService } from './application/ai-valuation.service';

@Module({
  controllers: [AiValuationController],
  providers: [AiValuationService],
  exports: [AiValuationService],
})
export class AiValuationModule {}
