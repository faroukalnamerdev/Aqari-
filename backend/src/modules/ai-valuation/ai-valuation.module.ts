import { Module } from '@nestjs/common';
import { AiValuationController } from './presentation/ai-valuation.controller';
import { AiValuationService } from './application/ai-valuation.service';
import {
  AI_VALUATION_REPOSITORY_PORT,
  VALUATION_ENGINE_PORT,
} from './domain/entities/index';
import {
  ExternalAiValuationEngineAdapter,
  PrismaAiValuationRepository,
} from './infrastructure/repositories/index';

@Module({
  controllers: [AiValuationController],
  providers: [
    AiValuationService,
    {
      provide: VALUATION_ENGINE_PORT,
      useClass: ExternalAiValuationEngineAdapter,
    },
    {
      provide: AI_VALUATION_REPOSITORY_PORT,
      useClass: PrismaAiValuationRepository,
    },
  ],
  exports: [AiValuationService],
})
export class AiValuationModule {}
