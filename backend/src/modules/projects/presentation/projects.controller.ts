import {
  Body,
  Controller,
  Delete,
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
import { ProjectsService } from '../application/projects.service';
import {
  AddProjectPropertyDto,
  CreateProjectDto,
  ProjectsQueryDto,
  UpdateProjectDto,
  UpdateProjectPropertyDto,
  UpdateProjectStatusDto,
} from '../application/dto';
import { ProjectOwnershipGuard } from './guards/project-ownership.guard';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  listPublicProjects(@Query() query: ProjectsQueryDto) {
    return this.projectsService.listPublicProjects(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get('mine')
  listMyProjects(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ProjectsQueryDto,
  ) {
    return this.projectsService.listMyProjects(user, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Post()
  createProject(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProjectDto,
  ) {
    return this.projectsService.createProject(user, dto);
  }

  @Get(':id')
  getProjectById(@Param('id') id: string) {
    return this.projectsService.getProjectById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get(':id/manage')
  getManagedProjectById(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.getProjectById(id, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch(':id')
  updateProject(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.updateProject(id, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch(':id/status')
  updateProjectStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProjectStatusDto,
  ) {
    return this.projectsService.updateProjectStatus(id, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Delete(':id')
  deleteProject(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.deleteProject(id, user);
  }

  @Get(':id/properties')
  getProjectProperties(@Param('id') id: string) {
    return this.projectsService.getProjectProperties(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get(':id/manage/properties')
  getManagedProjectProperties(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.getProjectProperties(id, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Post(':id/properties')
  addPropertyToProject(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AddProjectPropertyDto,
  ) {
    return this.projectsService.addPropertyToProject(id, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Patch(':id/properties/:propertyId')
  updateProjectProperty(
    @Param('id') id: string,
    @Param('propertyId') propertyId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProjectPropertyDto,
  ) {
    return this.projectsService.updateProjectProperty(id, propertyId, user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Delete(':id/properties/:propertyId')
  removePropertyFromProject(
    @Param('id') id: string,
    @Param('propertyId') propertyId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.removePropertyFromProject(id, propertyId, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnershipGuard)
  @Roles(Role.DEVELOPER, Role.ADMIN)
  @Get(':id/inquiries')
  getProjectInquiries(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.projectsService.getProjectInquiries(id, user);
  }
}
