import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { InquiriesService } from '../application/inquiries.service';
import { CreateMessageDto, MessagesQueryDto } from '../application/dto';

@UseGuards(JwtAuthGuard)
@Controller('inquiries/:inquiryId/messages')
export class MessagesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Get()
  listMessages(
    @Param('inquiryId') inquiryId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MessagesQueryDto,
  ) {
    return this.inquiriesService.getMessages(inquiryId, user, query);
  }

  @Post()
  sendMessage(
    @Param('inquiryId') inquiryId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMessageDto,
  ) {
    return this.inquiriesService.sendMessage(inquiryId, user, dto);
  }
}
