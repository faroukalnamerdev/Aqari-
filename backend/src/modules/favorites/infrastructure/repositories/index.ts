/**
 * Infrastructure Layer — Repositories & Adapters (favorites)
 * Uses PrismaService through typed structural delegates so the module compiles
 * cleanly before `prisma generate` and works seamlessly once generated.
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import type {
  FavoritePaginationOptions,
  FavoriteRecord,
  FavoritesRepositoryPort,
  PaginatedFavorites,
  PropertyLookupPort,
  PropertySummary,
} from '../../domain/entities/index';

interface RawFavoriteRow {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: Date;
}

interface PrismaFavoriteDelegate {
  findUnique(args: {
    where: { userId_propertyId: { userId: string; propertyId: string } };
  }): Promise<RawFavoriteRow | null>;
  create(args: {
    data: { userId: string; propertyId: string };
  }): Promise<RawFavoriteRow>;
  deleteMany(args: {
    where: { userId: string; propertyId: string };
  }): Promise<{ count: number }>;
  findMany(args: {
    where: { userId: string };
    orderBy?: { createdAt: 'asc' | 'desc' };
    skip?: number;
    take?: number;
    select?: { propertyId: true };
  }): Promise<Array<RawFavoriteRow | { propertyId: string }>>;
  count(args: { where: { userId: string } }): Promise<number>;
}

interface PrismaPropertyReadDelegate {
  findUnique(args: {
    where: { id: string };
  }): Promise<Record<string, unknown> | null>;
  findMany(args: {
    where: { id: { in: string[] } };
  }): Promise<Array<Record<string, unknown>>>;
}

function mapFavorite(row: RawFavoriteRow): FavoriteRecord {
  return {
    id: row.id,
    userId: row.userId,
    propertyId: row.propertyId,
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
  };
}

function toOptionalNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function mapPropertySummary(raw: Record<string, unknown>): PropertySummary {
  const images = Array.isArray(raw.images) ? raw.images : [];
  const firstImage = images[0] as Record<string, unknown> | string | undefined;
  const imageUrl =
    typeof raw.imageUrl === 'string'
      ? raw.imageUrl
      : typeof firstImage === 'string'
        ? firstImage
        : typeof firstImage?.url === 'string'
          ? firstImage.url
          : null;

  return {
    id: String(raw.id),
    title: typeof raw.title === 'string' ? raw.title : undefined,
    price: toOptionalNumber(raw.price),
    currency: typeof raw.currency === 'string' ? raw.currency : null,
    listingType:
      typeof raw.listingType === 'string'
        ? raw.listingType
        : typeof raw.purpose === 'string'
          ? raw.purpose
          : null,
    propertyType:
      typeof raw.propertyType === 'string'
        ? raw.propertyType
        : typeof raw.type === 'string'
          ? raw.type
          : null,
    city: typeof raw.city === 'string' ? raw.city : null,
    location:
      typeof raw.location === 'string'
        ? raw.location
        : typeof raw.address === 'string'
          ? raw.address
          : null,
    areaSqm: toOptionalNumber(raw.areaSqm ?? raw.area),
    rooms: toOptionalNumber(raw.rooms ?? raw.bedrooms),
    bathrooms: toOptionalNumber(raw.bathrooms),
    finishingCondition:
      typeof raw.finishingCondition === 'string'
        ? raw.finishingCondition
        : typeof raw.finishing === 'string'
          ? raw.finishing
          : null,
    facilities: Array.isArray(raw.facilities)
      ? raw.facilities.filter((f): f is string => typeof f === 'string')
      : [],
    imageUrl,
    status: typeof raw.status === 'string' ? raw.status : null,
  };
}

@Injectable()
export class PrismaFavoritesRepository implements FavoritesRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  private get delegate(): PrismaFavoriteDelegate | undefined {
    const candidate = this.prisma as unknown as {
      favorite?: PrismaFavoriteDelegate;
    };
    return candidate?.favorite;
  }

  isAvailable(): boolean {
    return typeof this.delegate?.findMany === 'function';
  }

  async findByUserAndProperty(
    userId: string,
    propertyId: string,
  ): Promise<FavoriteRecord | null> {
    if (!this.delegate) {
      throw new Error('Prisma favorite delegate is not initialized.');
    }
    const row = await this.delegate.findUnique({
      where: { userId_propertyId: { userId, propertyId } },
    });
    return row ? mapFavorite(row) : null;
  }

  async create(userId: string, propertyId: string): Promise<FavoriteRecord> {
    if (!this.delegate) {
      throw new Error('Prisma favorite delegate is not initialized.');
    }
    const row = await this.delegate.create({
      data: { userId, propertyId },
    });
    return mapFavorite(row);
  }

  async deleteByUserAndProperty(
    userId: string,
    propertyId: string,
  ): Promise<boolean> {
    if (!this.delegate) {
      throw new Error('Prisma favorite delegate is not initialized.');
    }
    const result = await this.delegate.deleteMany({
      where: { userId, propertyId },
    });
    return result.count > 0;
  }

  async findAllByUser(
    userId: string,
    pagination: FavoritePaginationOptions,
  ): Promise<PaginatedFavorites<FavoriteRecord>> {
    if (!this.delegate) {
      throw new Error('Prisma favorite delegate is not initialized.');
    }
    const skip = (pagination.page - 1) * pagination.limit;
    const [rows, total] = await Promise.all([
      this.delegate.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pagination.limit,
      }),
      this.delegate.count({ where: { userId } }),
    ]);

    return {
      items: (rows as RawFavoriteRow[]).map(mapFavorite),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / pagination.limit),
    };
  }

  async findAllPropertyIdsByUser(userId: string): Promise<string[]> {
    if (!this.delegate) {
      throw new Error('Prisma favorite delegate is not initialized.');
    }
    const rows = await this.delegate.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { propertyId: true },
    });
    return rows.map((row) => row.propertyId);
  }
}

/**
 * Read-only lookup adapter for the existing Property table (does NOT duplicate Property model).
 */
@Injectable()
export class PrismaPropertyLookupAdapter implements PropertyLookupPort {
  constructor(private readonly prisma: PrismaService) {}

  private get propertyDelegate(): PrismaPropertyReadDelegate | undefined {
    const candidate = this.prisma as unknown as {
      property?: PrismaPropertyReadDelegate;
    };
    return candidate?.property;
  }

  isAvailable(): boolean {
    return typeof this.propertyDelegate?.findUnique === 'function';
  }

  async findById(propertyId: string): Promise<PropertySummary | null> {
    if (!this.propertyDelegate) {
      return null;
    }
    const row = await this.propertyDelegate.findUnique({
      where: { id: propertyId },
    });
    return row ? mapPropertySummary(row) : null;
  }

  async findManyByIds(propertyIds: string[]): Promise<PropertySummary[]> {
    if (!this.propertyDelegate || propertyIds.length === 0) {
      return [];
    }
    const rows = await this.propertyDelegate.findMany({
      where: { id: { in: propertyIds } },
    });
    return rows.map(mapPropertySummary);
  }
}
