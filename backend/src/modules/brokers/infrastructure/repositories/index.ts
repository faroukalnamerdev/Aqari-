import { Injectable } from '@nestjs/common';
import { ApprovalStatus, InquiryStatus, Prisma, PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  BrokerDirectoryQueryDto,
  BrokerInquiriesQueryDto,
  BrokerPropertiesQueryDto,
} from '../../application/dto';

@Injectable()
export class BrokersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string) {
    return this.prisma.brokerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { managedProperties: true },
        },
      },
    });
  }

  findById(id: string) {
    return this.prisma.brokerProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { managedProperties: true },
        },
      },
    });
  }

  async createDefaultProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, phone: true, avatarUrl: true },
    });

    return this.prisma.brokerProfile.create({
      data: {
        userId,
        contactEmail: user?.email,
        contactPhone: user?.phone,
        profileImage: user?.avatarUrl,
        approvalStatus: ApprovalStatus.PENDING,
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
        },
        _count: {
          select: { managedProperties: true },
        },
      },
    });
  }

  async updateProfile(
    brokerProfileId: string,
    userId: string,
    profileData: Prisma.BrokerProfileUpdateInput,
    fullName?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      if (fullName) {
        await tx.user.update({
          where: { id: userId },
          data: { fullName },
        });
      }

      return tx.brokerProfile.update({
        where: { id: brokerProfileId },
        data: profileData,
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, role: true },
          },
          _count: {
            select: { managedProperties: true },
          },
        },
      });
    });
  }

  async listDirectory(query: BrokerDirectoryQueryDto, includeAllStatuses: boolean) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.BrokerProfileWhereInput = {};

    if (!includeAllStatuses) {
      where.approvalStatus = ApprovalStatus.APPROVED;
    } else if (query.approvalStatus) {
      where.approvalStatus = query.approvalStatus;
    }

    if (query.city?.trim()) {
      where.serviceAreas = { has: query.city.trim() };
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { companyName: { contains: term, mode: 'insensitive' } },
        { bio: { contains: term, mode: 'insensitive' } },
        { user: { fullName: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.brokerProfile.findMany({
        where,
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true },
          },
          _count: { select: { managedProperties: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.brokerProfile.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getDashboardStats(brokerId: string) {
    const [
      managedProperties,
      publishedListings,
      pendingReview,
      aiRecommendationsCount,
      totalInquiries,
      activeInquiries,
      distinctClients,
    ] = await Promise.all([
      this.prisma.property.count({
        where: { brokerId, status: { not: PropertyStatus.ARCHIVED } },
      }),
      this.prisma.property.count({
        where: { brokerId, status: PropertyStatus.PUBLISHED },
      }),
      this.prisma.property.count({
        where: { brokerId, status: PropertyStatus.PENDING },
      }),
      this.prisma.property.count({
        where: {
          brokerId,
          aiMatchScore: { not: null },
          status: { not: PropertyStatus.ARCHIVED },
        },
      }),
      this.prisma.inquiry.count({
        where: { property: { brokerId } },
      }),
      this.prisma.inquiry.count({
        where: {
          property: { brokerId },
          status: { in: [InquiryStatus.NEW, InquiryStatus.OPEN, InquiryStatus.SCHEDULED, InquiryStatus.FOLLOW_UP] },
        },
      }),
      this.prisma.inquiry.findMany({
        where: {
          property: { brokerId },
          status: { not: InquiryStatus.CLOSED },
        },
        select: { clientId: true, clientEmail: true, clientName: true },
      }),
    ]);

    const activeClientKeys = new Set(
      distinctClients.map((c) => c.clientId || c.clientEmail || c.clientName),
    );

    return {
      managedProperties,
      publishedListings,
      pendingReview,
      aiRecommendationsCount,
      totalInquiries,
      activeInquiries,
      activeClients: activeClientKeys.size,
    };
  }

  async listManagedProperties(brokerId: string, query: BrokerPropertiesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.PropertyWhereInput = { brokerId };

    if (query.status && query.status !== 'ALL') {
      if (query.status === 'AI_RECOMMENDED') {
        where.aiMatchScore = { not: null };
        where.status = { not: PropertyStatus.ARCHIVED };
      } else if (Object.values(PropertyStatus).includes(query.status as PropertyStatus)) {
        where.status = query.status as PropertyStatus;
      }
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { city: { contains: term, mode: 'insensitive' } },
        { district: { contains: term, mode: 'insensitive' } },
        {
          inquiries: {
            some: { clientName: { contains: term, mode: 'insensitive' } },
          },
        },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        include: {
          inquiries: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              clientName: true,
              budget: true,
              status: true,
              createdAt: true,
            },
          },
          _count: { select: { inquiries: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.property.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  findPropertyById(propertyId: string) {
    return this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        broker: { select: { id: true, userId: true, companyName: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        inquiries: { orderBy: { createdAt: 'desc' } },
        project: { select: { id: true, name: true, code: true, location: true } },
      },
    });
  }

  createProperty(data: Prisma.PropertyUncheckedCreateInput) {
    return this.prisma.property.create({
      data,
      include: {
        _count: { select: { inquiries: true } },
      },
    });
  }

  updateProperty(propertyId: string, data: Prisma.PropertyUpdateInput) {
    return this.prisma.property.update({
      where: { id: propertyId },
      data,
      include: {
        inquiries: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            clientName: true,
            budget: true,
            status: true,
            createdAt: true,
          },
        },
        _count: { select: { inquiries: true } },
      },
    });
  }

  async listBrokerInquiries(brokerId: string, query: BrokerInquiriesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.InquiryWhereInput = {
      property: { brokerId },
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { clientName: { contains: term, mode: 'insensitive' } },
        { message: { contains: term, mode: 'insensitive' } },
        { property: { title: { contains: term, mode: 'insensitive' } } },
        { property: { code: { contains: term, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.inquiry.findMany({
        where,
        include: {
          property: {
            select: { id: true, code: true, title: true, city: true, district: true, price: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  findInquiryById(inquiryId: string) {
    return this.prisma.inquiry.findUnique({
      where: { id: inquiryId },
      include: {
        property: {
          include: {
            broker: { select: { id: true, userId: true } },
          },
        },
      },
    });
  }

  updateInquiryStatus(inquiryId: string, status: InquiryStatus) {
    return this.prisma.inquiry.update({
      where: { id: inquiryId },
      data: {
        status,
        respondedAt: status !== InquiryStatus.NEW ? new Date() : undefined,
      },
      include: {
        property: {
          select: { id: true, code: true, title: true, city: true, district: true, price: true },
        },
      },
    });
  }
}
