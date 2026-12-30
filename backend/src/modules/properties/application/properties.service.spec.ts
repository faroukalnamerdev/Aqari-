import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PropertyPurpose, PropertyStatus, PropertyType, Role } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { StorageService } from '../../../infrastructure/storage/storage.service';
import { AuditLogsService } from '../../audit-logs/application/audit-logs.service';
import { PropertiesService } from './properties.service';

const ownerActor = {
  id: 'owner-1',
  email: 'owner@example.com',
  fullName: 'Ahmed Owner',
  role: Role.OWNER,
  isActive: true,
};

const otherOwner = {
  id: 'owner-2',
  email: 'other@example.com',
  fullName: 'Other Owner',
  role: Role.OWNER,
  isActive: true,
};

describe('PropertiesService', () => {
  let service: PropertiesService;
  let prisma: {
    property: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
      groupBy: jest.Mock;
    };
    propertyImage: {
      create: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    inquiry: {
      count: jest.Mock;
      findMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let storage: {
    validateImageFile: jest.Mock;
    savePropertyImage: jest.Mock;
    deleteFile: jest.Mock;
  };
  let auditLogs: { record: jest.Mock };

  beforeEach(() => {
    prisma = {
      property: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      propertyImage: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      inquiry: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      $transaction: jest.fn().mockImplementation(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return (arg as (tx: typeof prisma) => unknown)(prisma);
        }
        return Promise.all(arg as Promise<unknown>[]);
      }),
    };
    storage = {
      validateImageFile: jest.fn(),
      savePropertyImage: jest.fn(),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };
    auditLogs = { record: jest.fn().mockResolvedValue(undefined) };

    service = new PropertiesService(
      prisma as unknown as PrismaService,
      storage as unknown as StorageService,
      auditLogs as unknown as AuditLogsService,
    );
  });

  it('findPublic strictly filters status = PUBLISHED', async () => {
    await service.findPublic({ page: 1, limit: 10 });
    expect(prisma.property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: PropertyStatus.PUBLISHED }),
      }),
    );
  });

  it('findPublicById throws 404 when listing is not published', async () => {
    prisma.property.findFirst.mockResolvedValue(null);
    await expect(service.findPublicById('pending-id')).rejects.toThrow(NotFoundException);
  });

  it('creates an INACTIVE draft listing when submitForReview is false', async () => {
    prisma.property.create.mockImplementation(async ({ data }) => ({
      id: 'prop-1',
      ...data,
      created_at: new Date(),
      updated_at: new Date(),
      images: [],
    }));

    const result = await service.create(
      {
        title: 'Garden Apartment',
        propertyType: PropertyType.APARTMENT,
        purpose: PropertyPurpose.RENT,
        submitForReview: false,
      },
      ownerActor,
    );

    expect(result.status).toBe(PropertyStatus.INACTIVE);
    expect(result.ownerId).toBe(ownerActor.id);
    expect(auditLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PROPERTY_CREATED', entityId: 'prop-1' }),
    );
  });

  it('creates a PENDING listing when submitForReview is true and required fields are valid', async () => {
    prisma.property.create.mockImplementation(async ({ data }) => ({
      id: 'prop-2',
      ...data,
      created_at: new Date(),
      updated_at: new Date(),
      images: [],
    }));

    const result = await service.create(
      {
        title: 'Luxury Villa in Olaya',
        description: 'Modern 5 bedroom villa with private pool and parking.',
        propertyType: PropertyType.VILLA,
        purpose: PropertyPurpose.SALE,
        price: 3800000,
        currency: 'SAR',
        city: 'Riyadh',
        district: 'Olaya',
        areaSqm: 500,
        submitForReview: true,
      },
      ownerActor,
    );

    expect(result.status).toBe(PropertyStatus.PENDING);
    expect(auditLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PROPERTY_SUBMITTED', entityId: 'prop-2' }),
    );
  });

  it('rejects update when caller does not own the property', async () => {
    prisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      owner_id: ownerActor.id,
      status: PropertyStatus.PENDING,
    });

    await expect(
      service.update('prop-1', { title: 'Hijacked' }, otherOwner),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deletes stored image files when removing a property', async () => {
    prisma.property.findUnique.mockResolvedValue({
      id: 'prop-1',
      title: 'Villa',
      owner_id: ownerActor.id,
      status: PropertyStatus.INACTIVE,
      images: [{ url: '/uploads/properties/prop-1/img1.jpg' }],
    });
    prisma.property.delete.mockResolvedValue({});

    const res = await service.remove('prop-1', ownerActor);
    expect(res).toEqual({ deleted: true, id: 'prop-1' });
    expect(storage.deleteFile).toHaveBeenCalledWith('properties/prop-1/img1.jpg');
  });

  it('computes owner statistics including inquiries count', async () => {
    prisma.property.groupBy.mockResolvedValue([
      { status: PropertyStatus.PUBLISHED, _count: { _all: 3 } },
      { status: PropertyStatus.PENDING, _count: { _all: 2 } },
      { status: PropertyStatus.REJECTED, _count: { _all: 1 } },
      { status: PropertyStatus.INACTIVE, _count: { _all: 1 } },
    ]);
    prisma.inquiry.count.mockResolvedValue(9);

    const stats = await service.getOwnerStats(ownerActor);
    expect(stats).toEqual({
      total: 7,
      published: 3,
      pending: 2,
      rejected: 1,
      inactive: 1,
      totalInquiries: 9,
      byStatus: {
        PENDING: 2,
        PUBLISHED: 3,
        REJECTED: 1,
        INACTIVE: 1,
      },
    });
  });

  it('promotes next remaining image to primary when deleting the primary image', async () => {
    prisma.property.findUnique.mockResolvedValue({ id: 'prop-1', owner_id: ownerActor.id });
    prisma.propertyImage.findFirst
      .mockResolvedValueOnce({
        id: 'img-1',
        property_id: 'prop-1',
        url: '/uploads/properties/prop-1/img1.png',
        is_primary: true,
      })
      .mockResolvedValueOnce({
        id: 'img-2',
        property_id: 'prop-1',
        url: '/uploads/properties/prop-1/img2.png',
        is_primary: false,
      });

    await service.deleteImage('prop-1', 'img-1', ownerActor);

    expect(prisma.propertyImage.update).toHaveBeenCalledWith({
      where: { id: 'img-2' },
      data: { is_primary: true },
    });
    expect(storage.deleteFile).toHaveBeenCalledWith('properties/prop-1/img1.png');
  });
});
