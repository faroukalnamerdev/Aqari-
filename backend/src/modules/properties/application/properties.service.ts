import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PropertyStatus, Role } from '@prisma/client';
import * as path from 'path';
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
    orderBy: [{ is_primary: 'desc' as const }, { created_at: 'asc' as const }],
  },
  owner: {
    select: {
      id: true,
      full_name: true,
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

function deriveStorageKey(url: string): string {
  const withoutOrigin = url.replace(/^https?:\/\/[^/]+/i, '');
  return withoutOrigin.replace(/^\/?uploads\//i, '').replace(/^\/+/, '');
}

function mapPropertyImage(img: {
  id: string;
  property_id: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  is_primary: boolean;
  created_at: Date;
}) {
  return {
    id: img.id,
    propertyId: img.property_id,
    storageKey: deriveStorageKey(img.url),
    url: img.url,
    originalName: path.basename(img.url),
    mimeType: img.mime_type,
    sizeBytes: img.size_bytes,
    isPrimary: img.is_primary,
    sortOrder: 0,
    createdAt: img.created_at,
  };
}

function mapPropertyResponse(property: {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  purpose: string;
  property_type: string;
  price: Prisma.Decimal | string | number;
  currency: string;
  area_sqm: Prisma.Decimal | string | number;
  rooms: number;
  age_years: number;
  location_city: string;
  location_district: string;
  status: PropertyStatus;
  created_at: Date;
  updated_at: Date;
  owner?: { id: string; full_name: string; email?: string; phone: string | null; role: Role };
  images?: {
    id: string;
    property_id: string;
    url: string;
    mime_type: string;
    size_bytes: number;
    is_primary: boolean;
    created_at: Date;
  }[];
  _count?: { inquiries: number; reports: number };
}) {
  return {
    id: property.id,
    ownerId: property.owner_id,
    title: property.title,
    description: property.description,
    propertyType: property.property_type,
    purpose: property.purpose,
    price: property.price !== null && property.price !== undefined ? property.price.toString() : null,
    currency: property.currency,
    city: property.location_city,
    district: property.location_district,
    address: null,
    areaSqm:
      property.area_sqm !== null && property.area_sqm !== undefined
        ? property.area_sqm.toString()
        : null,
    rooms: property.rooms,
    bathrooms: null,
    propertyAge: property.age_years,
    finishingCondition: null,
    facilities: [],
    status: property.status,
    moderationNote: null,
    moderatedById: null,
    moderatedAt: null,
    createdAt: property.created_at,
    updatedAt: property.updated_at,
    owner: property.owner
      ? {
          id: property.owner.id,
          fullName: property.owner.full_name,
          ...(property.owner.email ? { email: property.owner.email } : {}),
          phone: property.owner.phone,
          role: property.owner.role,
        }
      : undefined,
    images: property.images ? property.images.map(mapPropertyImage) : [],
    ...(property._count ? { _count: property._count } : {}),
  };
}

function mapInquiryResponse(inq: {
  id: string;
  property_id: string | null;
  sender_id: string;
  receiver_id: string;
  message: string;
  status: string;
  created_at: Date;
  property?: { id: string; title: string; location_city: string; status: PropertyStatus } | null;
  sender?: { id: string; full_name: string; email: string; phone: string | null };
}) {
  return {
    id: inq.id,
    propertyId: inq.property_id,
    senderId: inq.sender_id,
    receiverId: inq.receiver_id,
    message: inq.message,
    contact: inq.sender?.phone ?? inq.sender?.email ?? null,
    status: inq.status,
    createdAt: inq.created_at,
    updatedAt: inq.created_at,
    property: inq.property
      ? {
          id: inq.property.id,
          title: inq.property.title,
          city: inq.property.location_city,
          status: inq.property.status,
        }
      : null,
    sender: inq.sender
      ? {
          id: inq.sender.id,
          fullName: inq.sender.full_name,
          email: inq.sender.email,
          phone: inq.sender.phone,
        }
      : undefined,
  };
}

function readCount(count: unknown): number {
  if (count && typeof count === 'object' && '_all' in count) {
    const value = (count as { _all?: number })._all;
    return typeof value === 'number' ? value : 0;
  }
  return 0;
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
        { location_city: { contains: term, mode: 'insensitive' } },
        { location_district: { contains: term, mode: 'insensitive' } },
      ];
    }
    if (query.city?.trim()) {
      where.location_city = { contains: query.city.trim(), mode: 'insensitive' };
    }
    if (query.district?.trim()) {
      where.location_district = { contains: query.district.trim(), mode: 'insensitive' };
    }
    if (query.propertyType) {
      where.property_type = query.propertyType;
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
      where.area_sqm = {
        ...(query.minArea !== undefined ? { gte: query.minArea } : {}),
        ...(query.maxArea !== undefined ? { lte: query.maxArea } : {}),
      };
    }
    if (query.rooms !== undefined) {
      where.rooms = { gte: query.rooms };
    }

    const skip = (query.page - 1) * query.limit;
    const sortColumn =
      query.sortBy === 'price'
        ? 'price'
        : query.sortBy === 'areaSqm'
          ? 'area_sqm'
          : 'created_at';
    const orderBy: Prisma.PropertyOrderByWithRelationInput = {
      [sortColumn]: query.sortOrder || 'desc',
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        skip,
        take: query.limit,
        orderBy,
        include: {
          images: {
            orderBy: [{ is_primary: 'desc' }, { created_at: 'asc' }],
          },
          owner: {
            select: {
              id: true,
              full_name: true,
              phone: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items: items.map(mapPropertyResponse),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /**
   * Public property details endpoint (consumed by Nasr's details page).
   * Returns 404 for non-PUBLISHED properties to prevent leaking unapproved listings.
   */
  async findPublicById(id: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id,
        status: PropertyStatus.PUBLISHED,
      },
      include: {
        images: {
          orderBy: [{ is_primary: 'desc' }, { created_at: 'asc' }],
        },
        owner: {
          select: {
            id: true,
            full_name: true,
            phone: true,
            role: true,
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found');
    }

    return mapPropertyResponse(property);
  }

  async findMine(
    actor: AuthenticatedUser,
    query: QueryOwnerPropertiesDto,
  ): Promise<PaginatedResult<unknown>> {
    const where: Prisma.PropertyWhereInput = {
      owner_id: actor.id,
    };

    if (query.status) {
      where.status = query.status;
    }
    if (query.purpose) {
      where.purpose = query.purpose;
    }
    if (query.propertyType) {
      where.property_type = query.propertyType;
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { location_city: { contains: term, mode: 'insensitive' } },
        { location_district: { contains: term, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { updated_at: 'desc' },
        include: PROPERTY_INCLUDE,
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items: items.map(mapPropertyResponse),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async getOwnerStats(actor: AuthenticatedUser) {
    const ownerFilter = actor.role === Role.ADMIN ? {} : { owner_id: actor.id };
    const inquiryFilter =
      actor.role === Role.ADMIN ? {} : { property: { owner_id: actor.id } };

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
    return mapPropertyResponse(property);
  }

  async create(dto: CreatePropertyDto, actor: AuthenticatedUser, meta?: RequestMeta) {
    const initialStatus: PropertyStatus =
      dto.submitForReview === false ? PropertyStatus.INACTIVE : PropertyStatus.PENDING;

    if (initialStatus === PropertyStatus.PENDING) {
      assertReadyForSubmission({
        title: dto.title,
        description: dto.description,
        property_type: dto.propertyType,
        purpose: dto.purpose,
        price: dto.price,
        location_city: dto.city,
        location_district: dto.district,
        area_sqm: dto.areaSqm,
      });
    }

    const created = await this.prisma.property.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim() || '',
        property_type: dto.propertyType,
        purpose: dto.purpose,
        price: dto.price !== undefined ? dto.price : 0,
        currency: dto.currency || 'SAR',
        location_city: dto.city?.trim() || 'Unspecified',
        location_district: dto.district?.trim() || 'Unspecified',
        area_sqm: dto.areaSqm !== undefined ? dto.areaSqm : 1,
        rooms: dto.rooms ?? 0,
        age_years: dto.propertyAge ?? 0,
        status: initialStatus,
        owner_id: actor.id,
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
        propertyType: created.property_type,
        purpose: created.purpose,
      },
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return mapPropertyResponse(created);
  }

  async update(
    id: string,
    dto: UpdatePropertyDto,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
      select: { id: true, owner_id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);

    const data: Prisma.PropertyUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.propertyType !== undefined) data.property_type = dto.propertyType;
    if (dto.purpose !== undefined) data.purpose = dto.purpose;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.city !== undefined) data.location_city = dto.city.trim();
    if (dto.district !== undefined) data.location_district = dto.district.trim();
    if (dto.areaSqm !== undefined) data.area_sqm = dto.areaSqm;
    if (dto.rooms !== undefined) data.rooms = dto.rooms;
    if (dto.propertyAge !== undefined) data.age_years = dto.propertyAge;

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

    return mapPropertyResponse(updated);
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

    return mapPropertyResponse(updated);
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
      data: { status: nextStatus },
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

    return mapPropertyResponse(updated);
  }

  async remove(id: string, actor: AuthenticatedUser, meta?: RequestMeta) {
    const existing = await this.prisma.property.findUnique({
      where: { id },
      include: { images: { select: { url: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(existing, actor);

    await this.prisma.property.delete({ where: { id } });

    await Promise.all(
      existing.images.map((img) => this.storage.deleteFile(deriveStorageKey(img.url))),
    );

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
      include: { images: { orderBy: { created_at: 'asc' } } },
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

    for (const file of files) {
      this.storage.validateImageFile(file);
    }

    const stored = await Promise.all(
      files.map((file) => this.storage.savePropertyImage(propertyId, file)),
    );

    const hasPrimaryAlready = property.images.some((img) => img.is_primary);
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

    const createdImages = await this.prisma.$transaction(async (tx) => {
      if (chooseNewPrimaryIndex >= 0 && hasPrimaryAlready) {
        await tx.propertyImage.updateMany({
          where: { property_id: propertyId, is_primary: true },
          data: { is_primary: false },
        });
      }

      const records = [];
      for (let i = 0; i < stored.length; i += 1) {
        const file = stored[i];
        const record = await tx.propertyImage.create({
          data: {
            property_id: propertyId,
            url: file.url,
            mime_type: file.mimeType,
            size_bytes: file.sizeBytes,
            is_primary: i === chooseNewPrimaryIndex,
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

    return createdImages.map(mapPropertyImage);
  }

  async setPrimaryImage(
    propertyId: string,
    imageId: string,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, owner_id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const image = await this.prisma.propertyImage.findFirst({
      where: { id: imageId, property_id: propertyId },
    });
    if (!image) {
      throw new NotFoundException('Property image not found');
    }

    await this.prisma.$transaction([
      this.prisma.propertyImage.updateMany({
        where: { property_id: propertyId },
        data: { is_primary: false },
      }),
      this.prisma.propertyImage.update({
        where: { id: imageId },
        data: { is_primary: true },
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

    const images = await this.prisma.propertyImage.findMany({
      where: { property_id: propertyId },
      orderBy: [{ is_primary: 'desc' }, { created_at: 'asc' }],
    });
    return images.map(mapPropertyImage);
  }

  async deleteImage(
    propertyId: string,
    imageId: string,
    actor: AuthenticatedUser,
    meta?: RequestMeta,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, owner_id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const image = await this.prisma.propertyImage.findFirst({
      where: { id: imageId, property_id: propertyId },
    });
    if (!image) {
      throw new NotFoundException('Property image not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.propertyImage.delete({ where: { id: imageId } });
      if (image.is_primary) {
        const nextImage = await tx.propertyImage.findFirst({
          where: { property_id: propertyId },
          orderBy: { created_at: 'asc' },
        });
        if (nextImage) {
          await tx.propertyImage.update({
            where: { id: nextImage.id },
            data: { is_primary: true },
          });
        }
      }
    });

    await this.storage.deleteFile(deriveStorageKey(image.url));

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
      ...(actor.role === Role.ADMIN ? {} : { property: { owner_id: actor.id } }),
      ...(query.propertyId ? { property_id: query.propertyId } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.inquiry.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          property: {
            select: { id: true, title: true, location_city: true, status: true },
          },
          sender: {
            select: { id: true, full_name: true, email: true, phone: true },
          },
        },
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return {
      items: items.map(mapInquiryResponse),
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
      select: { id: true, owner_id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    assertCanManageProperty(property, actor);

    const where: Prisma.InquiryWhereInput = { property_id: propertyId };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.inquiry.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { created_at: 'desc' },
        include: {
          property: {
            select: { id: true, title: true, location_city: true, status: true },
          },
          sender: {
            select: { id: true, full_name: true, email: true, phone: true },
          },
        },
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return {
      items: items.map(mapInquiryResponse),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }
}
