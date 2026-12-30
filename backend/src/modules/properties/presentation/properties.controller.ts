import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.interface';
import {
  MAX_IMAGE_SIZE_BYTES,
  UploadedFileInput,
} from '../../../infrastructure/storage/storage.service';
import { PropertiesService } from '../application/properties.service';
import {
  CreatePropertyDto,
  QueryOwnerInquiriesDto,
  QueryOwnerPropertiesDto,
  QueryPropertiesDto,
  UpdatePropertyDto,
  UpdatePropertyStatusDto,
} from '../application/dto';
import { MAX_IMAGES_PER_PROPERTY } from '../domain/rules/property-rules';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  // Static routes MUST be declared before parameterized `:id` routes.
  @Public()
  @Get()
  findPublic(@Query() query: QueryPropertiesDto) {
    return this.propertiesService.findPublic(query);
  }

  @Get('mine')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  findMine(@CurrentUser() user: AuthenticatedUser, @Query() query: QueryOwnerPropertiesDto) {
    return this.propertiesService.findMine(user, query);
  }

  @Get('mine/stats')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  getOwnerStats(@CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.getOwnerStats(user);
  }

  @Get('mine/inquiries')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  findOwnerInquiries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryOwnerInquiriesDto,
  ) {
    return this.propertiesService.findOwnerInquiries(user, query);
  }

  @Post()
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  create(
    @Body() dto: CreatePropertyDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.create(dto, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Public()
  @Get(':id')
  findOnePublic(@Param('id') id: string) {
    return this.propertiesService.findPublicById(id);
  }

  @Get(':id/manage')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  findOneForManagement(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.propertiesService.findOneForManagement(id, user);
  }

  @Get(':id/inquiries')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  findPropertyInquiries(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryOwnerInquiriesDto,
  ) {
    return this.propertiesService.findPropertyInquiries(id, user, query);
  }

  @Patch(':id')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.update(id, dto, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/submit')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  submitForReview(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.submitForReview(id, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Patch(':id/status')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePropertyStatusDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.updateStatus(id, dto, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Delete(':id')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.remove(id, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/images')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  @UseInterceptors(
    FilesInterceptor('images', MAX_IMAGES_PER_PROPERTY, {
      limits: {
        fileSize: MAX_IMAGE_SIZE_BYTES,
        files: MAX_IMAGES_PER_PROPERTY,
      },
    }),
  )
  uploadImages(
    @Param('id') id: string,
    @UploadedFiles() files: UploadedFileInput[],
    @Body('primaryIndex') primaryIndex: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.uploadImages(id, files, user, primaryIndex, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Patch(':id/images/:imageId/primary')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  setPrimaryImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.setPrimaryImage(id, imageId, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Delete(':id/images/:imageId')
  @Roles(Role.OWNER, Role.BROKER, Role.DEVELOPER, Role.ADMIN)
  deleteImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.propertiesService.deleteImage(id, imageId, user, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }
}
