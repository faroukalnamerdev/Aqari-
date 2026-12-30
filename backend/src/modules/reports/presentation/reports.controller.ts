import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { ReportsService } from '../application/reports.service';
import {
  CreateComplaintDto,
  CreateReportDto,
  QueryComplaintsDto,
  QueryReportsDto,
  UpdateComplaintDto,
  UpdateReportDto,
} from '../application/dto';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // Complaints endpoints MUST be declared before parameterized `:id` routes.
  @Post('complaints')
  createComplaint(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateComplaintDto,
    @Req() req: Request,
  ) {
    return this.reportsService.createComplaint(userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get('complaints')
  @Roles(Role.ADMIN)
  findAllComplaints(@Query() query: QueryComplaintsDto) {
    return this.reportsService.findAllComplaints(query);
  }

  @Get('complaints/:id')
  @Roles(Role.ADMIN)
  findComplaintById(@Param('id') id: string) {
    return this.reportsService.findComplaintById(id);
  }

  @Patch('complaints/:id')
  @Roles(Role.ADMIN)
  updateComplaint(
    @Param('id') id: string,
    @Body() dto: UpdateComplaintDto,
    @CurrentUser('id') actorId: string,
    @Req() req: Request,
  ) {
    return this.reportsService.updateComplaint(id, dto, actorId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post()
  createReport(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReportDto,
    @Req() req: Request,
  ) {
    return this.reportsService.createReport(userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get()
  @Roles(Role.ADMIN)
  findAllReports(@Query() query: QueryReportsDto) {
    return this.reportsService.findAllReports(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  findReportById(@Param('id') id: string) {
    return this.reportsService.findReportById(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  updateReport(
    @Param('id') id: string,
    @Body() dto: UpdateReportDto,
    @CurrentUser('id') actorId: string,
    @Req() req: Request,
  ) {
    return this.reportsService.updateReport(id, dto, actorId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }
}
