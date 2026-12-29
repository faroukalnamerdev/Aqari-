import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { DevelopersService } from '../application/developers.service';
import {
  DeveloperDirectoryQueryDto,
  DeveloperInquiriesQueryDto,
  UpdateDeveloperApprovalDto,
  UpdateDeveloperInquiryStatusDto,
  UpdateDeveloperProfileDto,
} from '../application/dto';
import { DeveloperOwnershipGuard } from './guards/developer-ownership.guard';

@Controller('developers')
export class DevelopersController {
  constructor(private readonly developersService: DevelopersService) {}

  @Get()
  listDevelopers(@Query() query: DeveloperDirectoryQueryDto) {
    return this.developersService.listDevelopers(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get('me/profile')
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.developersService.getMyProfile(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch('me/profile')
  updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDeveloperProfileDto,
  ) {
    return this.developersService.updateMyProfile(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get('me/dashboard')
  getMyDashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.developersService.getMyDashboard(user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get('me/inquiries')
  getMyInquiries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DeveloperInquiriesQueryDto,
  ) {
    return this.developersService.getMyInquiries(user, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch('me/inquiries/:inquiryId/status')
  updateInquiryStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('inquiryId') inquiryId: string,
    @Body() dto: UpdateDeveloperInquiryStatusDto,
  ) {
    return this.developersService.updateInquiryStatus(user, inquiryId, dto);
  }

  @Get(':id')
  getDeveloperById(@Param('id') id: string) {
    return this.developersService.getDeveloperById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, DeveloperOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch(':id/profile')
  updateDeveloperProfileById(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDeveloperProfileDto,
  ) {
    return this.developersService.updateDeveloperProfileById(id, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id/approval')
  updateApprovalStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDeveloperApprovalDto,
  ) {
    return this.developersService.updateApprovalStatus(id, user, dto);
  }
}
