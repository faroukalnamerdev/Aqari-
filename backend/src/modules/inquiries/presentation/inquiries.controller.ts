import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { InquiriesService } from '../application/inquiries.service';
import {
  CreateInquiryDto,
  InquiriesQueryDto,
  UpdateInquiryStatusDto,
} from '../application/dto';

@UseGuards(JwtAuthGuard)
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post()
  createInquiry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInquiryDto,
  ) {
    return this.inquiriesService.createInquiry(user, dto);
  }

  @Get()
  listInquiries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: InquiriesQueryDto,
  ) {
    return this.inquiriesService.listInquiries(user, query);
  }

  @Get(':id')
  getInquiryById(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inquiriesService.getInquiryById(id, user);
  }

  @Patch(':id/status')
  updateInquiryStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateInquiryStatusDto,
  ) {
    return this.inquiriesService.updateInquiryStatus(id, user, dto);
  }
}
