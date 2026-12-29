import { Global, Module } from '@nestjs/common';
import { AiAdapterService } from './ai-adapter.service';

@Global()
@Module({
  providers: [AiAdapterService],
  exports: [AiAdapterService],
})
export class AiAdapterModule {}
