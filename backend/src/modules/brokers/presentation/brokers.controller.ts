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
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { BrokersService } from '../application/brokers.service';
import {
  BrokerDirectoryQueryDto,
  BrokerInquiriesQueryDto,
  BrokerPropertiesQueryDto,
  CreateBrokerPropertyDto,
  UpdateBrokerApprovalDto,
  UpdateBrokerInquiryStatusDto,
  UpdateBrokerProfileDto,
  UpdateBrokerPropertyDto,
} from '../application/dto';
import { BrokerOwnershipGuard } from './guards/broker-ownership.guard';

@Controller('brokers')
export class BrokersController {
  constructor(private readonly brokersService: BrokersService) {}

  @Get()
  listBrokers(@Query() query: BrokerDirectoryQueryDto) {
    return this.brokersService.listBrokers(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Get('me/profile')
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.brokersService.getMyProfile(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Patch('me/profile')
  updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBrokerProfileDto,
  ) {
    return this.brokersService.updateMyProfile(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Get('me/dashboard')
  getMyDashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.brokersService.getMyDashboard(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Get('me/properties')
  getMyProperties(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: BrokerPropertiesQueryDto,
  ) {
    return this.brokersService.getMyProperties(user, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Post('me/properties')
  createManagedProperty(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBrokerPropertyDto,
  ) {
    return this.brokersService.createManagedProperty(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Get('me/properties/:propertyId')
  getMyPropertyById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId') propertyId: string,
  ) {
    return this.brokersService.getMyPropertyById(user, propertyId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Patch('me/properties/:propertyId')
  updateManagedProperty(
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId') propertyId: string,
    @Body() dto: UpdateBrokerPropertyDto,
  ) {
    return this.brokersService.updateManagedProperty(user, propertyId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Get('me/inquiries')
  getMyInquiries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: BrokerInquiriesQueryDto,
  ) {
    return this.brokersService.getMyInquiries(user, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Patch('me/inquiries/:inquiryId/status')
  updateInquiryStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('inquiryId') inquiryId: string,
    @Body() dto: UpdateBrokerInquiryStatusDto,
  ) {
    return this.brokersService.updateInquiryStatus(user, inquiryId, dto);
  }

  @Get(':id')
  getBrokerById(@Param('id') id: string) {
    return this.brokersService.getBrokerById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, BrokerOwnershipGuard)
  @Roles(Role.BROKER, Role.ADMIN)
  @Patch(':id/profile')
  updateBrokerProfileById(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBrokerProfileDto,
  ) {
    return this.brokersService.updateBrokerProfileById(id, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id/approval')
  updateApprovalStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateBrokerApprovalDto,
  ) {
    return this.brokersService.updateApprovalStatus(id, user, dto);
  }
}
