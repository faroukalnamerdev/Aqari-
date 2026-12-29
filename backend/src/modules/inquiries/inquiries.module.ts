import { Module } from '@nestjs/common';
import { InquiriesController } from './presentation/inquiries.controller';
import { InquiriesService } from './application/inquiries.service';

@Module({
  controllers: [InquiriesController],
  providers: [InquiriesService],
  exports: [InquiriesService],
})
export class InquiriesModule {}
