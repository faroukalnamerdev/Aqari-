import { Injectable } from '@nestjs/common';
import { InquiryStatus, Prisma, PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { InquiriesQueryDto, MessagesQueryDto } from '../../application/dto';

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  role: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const PROPERTY_REF_SELECT = {
  id: true,
  code: true,
  title: true,
  price: true,
  currency: true,
  city: true,
  district: true,
  imageUrl: true,
  ownerId: true,
  status: true,
} satisfies Prisma.PropertySelect;

@Injectable()
export class InquiriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, fullName: true, email: true, phone: true, role: true, isActive: true },
    });
  }

  findPropertyById(id: string) {
    return this.prisma.property.findUnique({
      where: { id },
      select: PROPERTY_REF_SELECT,
    });
  }

  createInquiryWithInitialMessage(params: {
    propertyId?: string;
    clientId: string;
    recipientId: string;
    clientName: string;
    clientEmail?: string;
    clientPhone?: string;
    budget?: number;
    financingType?: string;
    message: string;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const inquiry = await tx.inquiry.create({
        data: {
          propertyId: params.propertyId,
          clientId: params.clientId,
          recipientId: params.recipientId,
          clientName: params.clientName,
          clientEmail: params.clientEmail,
          clientPhone: params.clientPhone,
          budget: params.budget,
          financingType: params.financingType,
          message: params.message,
          status: InquiryStatus.NEW,
        },
        include: {
          property: { select: PROPERTY_REF_SELECT },
          client: { select: SAFE_USER_SELECT },
          recipient: { select: SAFE_USER_SELECT },
        },
      });

      const firstMessage = await tx.inquiryMessage.create({
        data: {
          inquiryId: inquiry.id,
          senderId: params.clientId,
          body: params.message,
          isRead: false,
        },
        include: {
          sender: { select: SAFE_USER_SELECT },
        },
      });

      return { ...inquiry, messages: [firstMessage], _count: { messages: 1 } };
    });
  }

  async listAuthorizedInquiries(
    userId: string,
    isAdmin: boolean,
    query: InquiriesQueryDto,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where: Prisma.InquiryWhereInput = {};

    if (!isAdmin) {
      where.OR = [
        { clientId: userId },
        { recipientId: userId },
        { property: { ownerId: userId } },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.propertyId) {
      where.propertyId = query.propertyId;
    }

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { clientName: { contains: term, mode: 'insensitive' } },
            { message: { contains: term, mode: 'insensitive' } },
            { property: { title: { contains: term, mode: 'insensitive' } } },
            { property: { city: { contains: term, mode: 'insensitive' } } },
            { property: { code: { contains: term, mode: 'insensitive' } } },
          ],
        },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.inquiry.findMany({
        where,
        include: {
          property: { select: PROPERTY_REF_SELECT },
          client: { select: SAFE_USER_SELECT },
          recipient: { select: SAFE_USER_SELECT },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { sender: { select: SAFE_USER_SELECT } },
          },
          _count: { select: { messages: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.inquiry.count({ where }),
    ]);

    const unreadCounts = await Promise.all(
      items.map((item) =>
        this.prisma.inquiryMessage.count({
          where: {
            inquiryId: item.id,
            senderId: { not: userId },
            isRead: false,
          },
        }),
      ),
    );

    return {
      items: items.map((item, idx) => ({
        ...item,
        unreadCount: unreadCounts[idx] ?? 0,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  findInquiryById(id: string) {
    return this.prisma.inquiry.findUnique({
      where: { id },
      include: {
        property: { select: PROPERTY_REF_SELECT },
        client: { select: SAFE_USER_SELECT },
        recipient: { select: SAFE_USER_SELECT },
        _count: { select: { messages: true } },
      },
    });
  }

  updateInquiryStatus(id: string, status: InquiryStatus) {
    return this.prisma.inquiry.update({
      where: { id },
      data: {
        status,
        respondedAt: status !== InquiryStatus.NEW ? new Date() : undefined,
      },
      include: {
        property: { select: PROPERTY_REF_SELECT },
        client: { select: SAFE_USER_SELECT },
        recipient: { select: SAFE_USER_SELECT },
        _count: { select: { messages: true } },
      },
    });
  }

  async listMessages(inquiryId: string, viewerUserId: string, query: MessagesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 100;

    // Mark incoming messages from the other party as read on retrieval
    await this.prisma.inquiryMessage.updateMany({
      where: {
        inquiryId,
        senderId: { not: viewerUserId },
        isRead: false,
      },
      data: { isRead: true },
    });

    const [items, total] = await Promise.all([
      this.prisma.inquiryMessage.findMany({
        where: { inquiryId },
        include: { sender: { select: SAFE_USER_SELECT } },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.inquiryMessage.count({ where: { inquiryId } }),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  createMessageAndTouchInquiry(params: {
    inquiryId: string;
    senderId: string;
    body: string;
    moveToOpen: boolean;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.inquiryMessage.create({
        data: {
          inquiryId: params.inquiryId,
          senderId: params.senderId,
          body: params.body,
          isRead: false,
        },
        include: {
          sender: { select: SAFE_USER_SELECT },
        },
      });

      await tx.inquiry.update({
        where: { id: params.inquiryId },
        data: {
          updatedAt: new Date(),
          ...(params.moveToOpen
            ? { status: InquiryStatus.OPEN, respondedAt: new Date() }
            : {}),
        },
      });

      return message;
    });
  }

  isPublishedProperty(status: PropertyStatus): boolean {
    return status === PropertyStatus.PUBLISHED;
  }
}
