import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { DashboardService } from '../application/dashboard.service';
import {
  ModeratePropertyDto,
  QueryAdminPropertiesDto,
  UpdateSystemSettingDto,
} from '../application/dto';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  getSummary(@CurrentUser('role') role: Role) {
    return this.dashboardService.getSummaryForRole(role);
  }

  @Get('admin/statistics')
  @Roles(Role.ADMIN)
  getAdminStatistics() {
    return this.dashboardService.getAdminStatistics();
  }

  @Get('admin/properties')
  @Roles(Role.ADMIN)
  getPropertiesForModeration(@Query() query: QueryAdminPropertiesDto) {
    return this.dashboardService.findPropertiesForModeration(query);
  }

  @Patch('admin/properties/:id/moderate')
  @Roles(Role.ADMIN)
  moderateProperty(
    @Param('id') id: string,
    @Body() dto: ModeratePropertyDto,
    @CurrentUser('id') actorId: string,
    @Req() req: Request,
  ) {
    return this.dashboardService.moderateProperty(id, dto, actorId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get('admin/settings')
  @Roles(Role.ADMIN)
  getSettings() {
    return this.dashboardService.getSettings();
  }

  @Patch('admin/settings/:key')
  @Roles(Role.ADMIN)
  updateSetting(
    @Param('key') key: string,
    @Body() dto: UpdateSystemSettingDto,
    @CurrentUser('id') actorId: string,
    @Req() req: Request,
  ) {
    return this.dashboardService.updateSetting(key, dto, actorId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }
}
