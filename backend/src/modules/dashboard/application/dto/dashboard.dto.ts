import { IsDefined, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PropertyStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../../../common/dto/pagination.dto';

export class QueryAdminPropertiesDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PropertyStatus)
  status?: PropertyStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class ModeratePropertyDto {
  @IsEnum(PropertyStatus)
  status: PropertyStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  moderationNote?: string;
}

export class UpdateSystemSettingDto {
  @IsDefined()
  value: unknown;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
