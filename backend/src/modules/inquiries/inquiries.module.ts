import { Module } from '@nestjs/common';
import { InquiriesController } from './presentation/inquiries.controller';
import { MessagesController } from './presentation/messages.controller';
import { InquiriesService } from './application/inquiries.service';
import { InquiriesRepository } from './infrastructure/repositories';

@Module({
  controllers: [InquiriesController, MessagesController],
  providers: [InquiriesService, InquiriesRepository],
  exports: [InquiriesService, InquiriesRepository],
})
export class InquiriesModule {}
