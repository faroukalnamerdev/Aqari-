import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PropertyStatus, Role } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  StorageService,
  UploadedFileInput,
} from '../../../infrastructure/storage/storage.service';
import {
  buildPaginationMeta,
  PaginatedResult,
} from '../../../common/dto/pagination.dto';
import { AuthenticatedUser } from '../../../common/types/authenticated-user.interface';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import { RequestMeta } from '../../users/application/users.service';
import {
  assertCanManageProperty,
  assertReadyForSubmission,
  MAX_IMAGES_PER_PROPERTY,
  resolvePropertyStatusTransition,
} from '../domain/rules/property-rules';
import {
  CreatePropertyDto,
  QueryOwnerInquiriesDto,
  QueryOwnerPropertiesDto,
  QueryPropertiesDto,
  UpdatePropertyDto,
  UpdatePropertyStatusDto,
} from './dto/properties.dto';

const PROPERTY_INCLUDE = {
  images: {
    orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
  owner: {
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
    },
  },
  _count: {
    select: {
      inquiries: true,
      reports: true,
    },
  },
} satisfies Prisma.PropertyInclude;

function normalizeFacilities(facilities?: string[]): string[] {
  if (!facilities) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of facilities) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  /**
   * Public listing search — strictly restricted to PUBLISHED properties.
   */
  async findPublic(query: QueryPropertiesDto): Promise<PaginatedResult<unknown>> {
    const where: Prisma.PropertyWhereInput = {
      status: PropertyStatus.PUBLISHED,
    };

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { city: { contains: term, mode: 'insensitive' } },
        { district: { contains: term, mode: 'insensitive' } },
      ];
    }
    if (query.city?.trim()) {
      where.city = { contains: query.city.trim(), mode: 'insensitive' };
    }
    if (query.district?.trim()) {
      where.district = { contains: query.district.trim(), mode: 'insensitive' };
    }
    if (query.propertyType) {
      where.propertyType = query.propertyType;
    }
    if (query.purpose) {
      where.purpose = query.purpose;
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }
    if (query.minArea !== undefined || query.maxArea !== undefined) {
      where.areaSqm = {
        ...(query.minArea !== undefined ? { gte: query.minArea } : {}),
        ...(query.maxArea !== undefined ? { lte: query.maxArea } : {}),
      };
    }
    if (query.rooms !== undefined) {
      where.rooms = { gte: query.rooms };
    }
    if (query.bathrooms !== undefined) {
      where.bathrooms = { gte: query.bathrooms };
    }

    const skip = (query.page - 1) * query.limit;
    const orderBy: Prisma.PropertyOrderByWithRelationInput = {
      [query.sortBy || 'createdAt']: query.sortOrder || 'desc',
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        skip,
        take: query.limit,
        orderBy,
        include: {
          images: {
            orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
          },
          owner: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /**
   * Public property details endpoint (consumed by Nasr's details page).
   * Returns 404 for non-PUBLISHED properties to prevent leaking drafts/rejected listings.
   */
  async findPublicById(id: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id,
        status: PropertyStatus.PUBLISHED,
      },
      include: {
        images: {
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
        owner: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found');
    }

    return property;
  }

  async findMine(
    actor: AuthenticatedUser,
    query: QueryOwnerPropertiesDto,
  ): Promise<PaginatedResult<unknown>> {
    const where: Prisma.PropertyWhereInput = {
      ownerId: actor.id,
    };

    if (query.status) {
      where.status = query.status;
    }
    if (query.purpose) {
      where.purpose = query.purpose;
    }
    if (query.propertyType) {
      where.propertyType = query.propertyType;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { city: { contains: term, mode: 'insensitive' } },
        { district: { contains: term, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { updatedAt: 'desc' },
        include: PROPERTY_INCLUDE,
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async getOwnerStats(actor: AuthenticatedUser) {
    const ownerFilter = actor.role === Role.ADMIN ? {} : { ownerId: actor.id };
    const inquiryFilter =
      actor.role === Role.ADMIN ? {} : { property: { ownerId: actor.id } };

    const [byStatusRaw, totalInquiries] = await this.prisma.$transaction([
      this.prisma.property.groupBy({
        by: ['status'],
        where: ownerFilter,
        orderBy: { status: 'asc' },
        _count: { _all: true },
      }),
      this.prisma.inquiry.count({
        where: inquiryFilter,
      }),
    ]);

    const readCount = (count: unknown): number => {
      if (count && typeof count === 'object' && '_all' in count) {
        const value = (count as { _all?: number })._all;
        return typeof value === 'number' ? value : 0;
      }
      return 0;
    };

    const byStatus = Object.values(PropertyStatus).reduce(
      (acc, s) => ({ ...acc, [s]: 0 }),
      {} as Record<PropertyStatus, number>,
    );

    let total = 0;
    for (const row of byStatusRaw) {
      const c = readCount(row._count);
      byStatus[row.status] = c;
      total += c;
    }

    return {
      total,
      published: byStatus[PropertyStatus.PUBLISHED],
      pending: byStatus[PropertyStatus.PENDING],
      rejected: byStatus[PropertyStatus.REJECTED],
      draft: byStatus[PropertyStatus.DRAFT],
      inactive: byStatus[PropertyStatus.INACTIVE],
      totalInquiries,
      byStatus,
    };
  }

  async findOneForManagement(id: string, actor: AuthenticatedUser) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: PROPERTY_INCLUDE,
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);
    return property;
  }

  async create(dto: CreatePropertyDto, actor: AuthenticatedUser, meta?: RequestMeta) {
    const facilities = normalizeFacilities(dto.facilities);
    let initialStatus: PropertyStatus = PropertyStatus.DRAFT;

    if (dto.submitForReview) {
      assertReadyForSubmission({
        title: dto.title,
        description: dto.description,
        propertyType: dto.propertyType,
        purpose: dto.purpose,
        price: dto.price,
        city: dto.city,
        areaSqm: dto.areaSqm,
      });
      initialStatus = PropertyStatus.PENDING;
    }

    const created = await this.prisma.property.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        propertyType: dto.propertyType,
        purpose: dto.purpose,
        price: dto.price !== undefined ? dto.price : null,
        currency: dto.currency || 'SAR',
        city: dto.city?.trim() || null,
        district: dto.district?.trim() || null,
        address: dto.address?.trim() || null,
        areaSqm: dto.areaSqm !== undefined ? dto.areaSqm : null,
        rooms: dto.rooms !== undefined ? dto.rooms : null,
        bathrooms: dto.bathrooms !== undefined ? dto.bathrooms : null,
        propertyAge: dto.propertyAge !== undefined ? dto.propertyAge : null,
        finishingCondition: dto.finishingCondition ?? null,
        facilities,
        status: initialStatus,
        ownerId: actor.id,
      },
      include: PROPERTY_INCLUDE,
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: initialStatus === PropertyStatus.PENDING ? 'PROPERTY_SUBMITTED' : 'PROPERTY_CREATED',
      entityType: 'Property',
      entityId: created.id,
      metadata: {
        status: initialStatus,
        propertyType: created.propertyType,
        purpose: created.purpose,
      },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return created;
  }

  async update(
    id: string,
    dto: UpdatePropertyDto,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true, moderatedAt: true },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);

    const data: Prisma.PropertyUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim() || null;
    if (dto.propertyType !== undefined) data.propertyType = dto.propertyType;
    if (dto.purpose !== undefined) data.purpose = dto.purpose;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.city !== undefined) data.city = dto.city.trim() || null;
    if (dto.district !== undefined) data.district = dto.district.trim() || null;
    if (dto.address !== undefined) data.address = dto.address.trim() || null;
    if (dto.areaSqm !== undefined) data.areaSqm = dto.areaSqm;
    if (dto.rooms !== undefined) data.rooms = dto.rooms;
    if (dto.bathrooms !== undefined) data.bathrooms = dto.bathrooms;
    if (dto.propertyAge !== undefined) data.propertyAge = dto.propertyAge;
    if (dto.finishingCondition !== undefined) data.finishingCondition = dto.finishingCondition;
    if (dto.facilities !== undefined) data.facilities = normalizeFacilities(dto.facilities);

    const updated = await this.prisma.property.update({
      where: { id },
      data,
      include: PROPERTY_INCLUDE,
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_UPDATED',
      entityType: 'Property',
      entityId: id,
      metadata: { updatedFields: Object.keys(data) },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  async submitForReview(id: string, actor: AuthenticatedUser, meta?: RequestMeta) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);
    assertReadyForSubmission(existing);

    const nextStatus = resolvePropertyStatusTransition(
      existing,
      PropertyStatus.PENDING,
      actor.role,
    );

    const updated = await this.prisma.property.update({
      where: { id },
      data: { status: nextStatus },
      include: PROPERTY_INCLUDE,
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_SUBMITTED',
      entityType: 'Property',
      entityId: id,
      metadata: { previousStatus: existing.status, newStatus: nextStatus },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  async updateStatus(
    id: string,
    dto: UpdatePropertyStatusDto,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);

    const nextStatus = resolvePropertyStatusTransition(existing, dto.status, actor.role);

    if (nextStatus === PropertyStatus.PENDING) {
      assertReadyForSubmission(existing);
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(actor.role === Role.ADMIN && nextStatus === PropertyStatus.PUBLISHED
          ? { moderatedById: actor.id, moderatedAt: new Date() }
          : {}),
      },
      include: PROPERTY_INCLUDE,
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_STATUS_UPDATED',
      entityType: 'Property',
      entityId: id,
      metadata: { previousStatus: existing.status, newStatus: nextStatus },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  async remove(id: string, actor: AuthenticatedUser, meta?: RequestMeta) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
      include: { images: { select: { storageKey: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);

    await this.prisma.property.delete({ where: { id } });

    await Promise.all(existing.images.map((img) => this.storage.deleteFile(img.storageKey)));

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_DELETED',
      entityType: 'Property',
      entityId: id,
      metadata: { title: existing.title },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { deleted: true, id };
  }

  async uploadImages(
    propertyId: string,
    files: UploadedFileInput[],
    actor: AuthenticatedUser,
    primaryIndexRaw?: string,
    meta?: RequestMeta,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Please select at least one image file to upload.');
    }

    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    if (property.images.length + files.length > MAX_IMAGES_PER_PROPERTY) {
      throw new BadRequestException(
        `A property can have at most ${MAX_IMAGES_PER_PROPERTY} images (currently has ${property.images.length}).`,
      );
    }

    // Validate every file before persisting any of them
    for (const file of files) {
      this.storage.validateImageFile(file);
    }

    const stored = await Promise.all(
      files.map((file) => this.storage.savePropertyImage(propertyId, file)),
    );

    const hasPrimaryAlready = property.images.some((img) => img.isPrimary);
    const parsedPrimaryIndex =
      primaryIndexRaw !== undefined && primaryIndexRaw !== ''
        ? Number.parseInt(primaryIndexRaw, 10)
        : NaN;
    const chooseNewPrimaryIndex =
      Number.isInteger(parsedPrimaryIndex) &&
      parsedPrimaryIndex >= 0 &&
      parsedPrimaryIndex < stored.length
        ? parsedPrimaryIndex
        : hasPrimaryAlready
          ? -1
          : 0;

    const startOrder = property.images.length;

    const createdImages = await this.prisma.$transaction(async (tx) => {
      if (chooseNewPrimaryIndex >= 0 && hasPrimaryAlready) {
        await tx.propertyImage.updateMany({
          where: { propertyId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      const records = [];
      for (let i = 0; i < stored.length; i += 1) {
        const file = stored[i];
        const record = await tx.propertyImage.create({
          data: {
            propertyId,
            storageKey: file.storageKey,
            url: file.url,
            originalName: file.originalName,
            mimeType: file.mimeType,
            sizeBytes: file.sizeBytes,
            isPrimary: i === chooseNewPrimaryIndex,
            sortOrder: startOrder + i,
          },
        });
        records.push(record);
      }
      return records;
    });

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_IMAGES_UPLOADED',
      entityType: 'Property',
      entityId: propertyId,
      metadata: { count: createdImages.length },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return createdImages;
  }

  async setPrimaryImage(
    propertyId: string,
    imageId: string,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, ownerId: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const image = await this.prisma.propertyImage.findFirst({
      where: { id: imageId, propertyId },
    });
    if (!image) {
      throw new NotFoundException('Property image not found');
    }

    await this.prisma.$transaction([
      this.prisma.propertyImage.updateMany({
        where: { propertyId },
        data: { isPrimary: false },
      }),
      this.prisma.propertyImage.update({
        where: { id: imageId },
        data: { isPrimary: true },
      }),
    ]);

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_PRIMARY_IMAGE_SET',
      entityType: 'Property',
      entityId: propertyId,
      metadata: { imageId },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return this.prisma.propertyImage.findMany({
      where: { propertyId },
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
    });
  }

  async deleteImage(
    propertyId: string,
    imageId: string,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, ownerId: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const image = await this.prisma.propertyImage.findFirst({
      where: { id: imageId, propertyId },
    });
    if (!image) {
      throw new NotFoundException('Property image not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.propertyImage.delete({ where: { id: imageId } });
      if (image.isPrimary) {
        const nextImage = await tx.propertyImage.findFirst({
          where: { propertyId },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });
        if (nextImage) {
          await tx.propertyImage.update({
            where: { id: nextImage.id },
            data: { isPrimary: true },
          });
        }
      }
    });

    await this.storage.deleteFile(image.storageKey);

    await this.auditLogs.record({
      actorId: actor.id,
      action: 'PROPERTY_IMAGE_DELETED',
      entityType: 'Property',
      entityId: propertyId,
      metadata: { imageId },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { deleted: true, id: imageId };
  }

  async findOwnerInquiries(
    actor: AuthenticatedUser,
    query: QueryOwnerInquiriesDto,
  ): Promise<PaginatedResult<unknown>> {
    const where: Prisma.InquiryWhereInput = {
      ...(actor.role === Role.ADMIN ? {} : { property: { ownerId: actor.id } }),
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.inquiry.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: {
            select: { id: true, title: true, city: true, status: true },
          },
          sender: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
        },
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async findPropertyInquiries(
    propertyId: string,
    actor: AuthenticatedUser,
    query: QueryOwnerInquiriesDto,
  ): Promise<PaginatedResult<unknown>> {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, ownerId: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const where: Prisma.InquiryWhereInput = { propertyId };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.inquiry.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          property: {
            select: { id: true, title: true, city: true, status: true },
          },
          sender: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
        },
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }
}
