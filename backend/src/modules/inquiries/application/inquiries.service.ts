import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InquiryStatus, PropertyStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import {
  CreateInquiryDto,
  CreateMessageDto,
  InquiriesQueryDto,
  MessagesQueryDto,
  UpdateInquiryStatusDto,
} from './dto';
import { InquiriesRepository } from '../infrastructure/repositories';
import {
  canAccessInquiry,
  canUpdateInquiryStatus,
  hasValidTarget,
  isRecipientOfInquiry,
  normalizeMessageBody,
} from '../domain/rules';

@Injectable()
export class InquiriesService {
  constructor(private readonly inquiriesRepo: InquiriesRepository) {}

  private formatInquiry<
    T extends {
      budget?: unknown;
      property?: { price: unknown; ownerId?: string } | null;
    },
  >(inquiry: T) {
    return {
      ...inquiry,
      budget: inquiry.budget != null ? Number(inquiry.budget) : null,
      property: inquiry.property
        ? {
            ...inquiry.property,
            price: Number(inquiry.property.price),
          }
        : null,
    };
  }

  async createInquiry(user: AuthenticatedUser, dto: CreateInquiryDto) {
    if (!hasValidTarget(dto.propertyId, dto.recipientId)) {
      throw new BadRequestException(
        'An inquiry must reference a valid propertyId or recipientId.',
      );
    }

    const message = normalizeMessageBody(dto.message);
    if (!message) {
      throw new BadRequestException('Inquiry message cannot be empty.');
    }

    const sender = await this.inquiriesRepo.findUserById(user.id);
    if (!sender || !sender.isActive) {
      throw new ForbiddenException('Authenticated sender account is not active.');
    }

    let resolvedRecipientId = dto.recipientId?.trim() || undefined;
    let resolvedPropertyId: string | undefined;

    if (dto.propertyId?.trim()) {
      const property = await this.inquiriesRepo.findPropertyById(dto.propertyId.trim());
      if (!property || property.status !== PropertyStatus.PUBLISHED) {
        throw new NotFoundException('Published property not found.');
      }
      resolvedPropertyId = property.id;
      if (!resolvedRecipientId) {
        resolvedRecipientId = property.ownerId;
      }
    }

    if (!resolvedRecipientId) {
      throw new BadRequestException('Unable to determine inquiry recipient.');
    }

    const recipient = await this.inquiriesRepo.findUserById(resolvedRecipientId);
    if (!recipient || !recipient.isActive) {
      throw new NotFoundException('Recipient user not found or inactive.');
    }

    if (resolvedRecipientId === user.id && resolvedPropertyId) {
      throw new BadRequestException('You cannot submit an inquiry to your own listing.');
    }

    const created = await this.inquiriesRepo.createInquiryWithInitialMessage({
      propertyId: resolvedPropertyId,
      clientId: user.id,
      recipientId: resolvedRecipientId,
      clientName: dto.clientName?.trim() || sender.fullName,
      clientEmail: dto.clientEmail?.trim() || sender.email,
      clientPhone: dto.clientPhone?.trim() || sender.phone || undefined,
      budget: dto.budget,
      financingType: dto.financingType?.trim(),
      message,
    });

    return this.formatInquiry(created);
  }

  async listInquiries(user: AuthenticatedUser, query: InquiriesQueryDto) {
    const result = await this.inquiriesRepo.listAuthorizedInquiries(
      user.id,
      user.role === 'ADMIN',
      query,
    );
    return {
      ...result,
      items: result.items.map((item) => this.formatInquiry(item)),
    };
  }

  async getInquiryById(inquiryId: string, user: AuthenticatedUser) {
    const inquiry = await this.inquiriesRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const allowed = canAccessInquiry(user.id, user.role, {
      clientId: inquiry.clientId,
      recipientId: inquiry.recipientId,
      propertyOwnerId: inquiry.property?.ownerId,
    });
    if (!allowed) {
      throw new ForbiddenException('You are not authorized to view this conversation.');
    }

    return this.formatInquiry(inquiry);
  }

  async updateInquiryStatus(
    inquiryId: string,
    user: AuthenticatedUser,
    dto: UpdateInquiryStatusDto,
  ) {
    const inquiry = await this.inquiriesRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const allowed = canUpdateInquiryStatus(user.id, user.role, {
      clientId: inquiry.clientId,
      recipientId: inquiry.recipientId,
      propertyOwnerId: inquiry.property?.ownerId,
    });
    if (!allowed) {
      throw new ForbiddenException('You are not authorized to update this inquiry status.');
    }

    const updated = await this.inquiriesRepo.updateInquiryStatus(inquiryId, dto.status);
    return this.formatInquiry(updated);
  }

  async getMessages(
    inquiryId: string,
    user: AuthenticatedUser,
    query: MessagesQueryDto,
  ) {
    const inquiry = await this.inquiriesRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const allowed = canAccessInquiry(user.id, user.role, {
      clientId: inquiry.clientId,
      recipientId: inquiry.recipientId,
      propertyOwnerId: inquiry.property?.ownerId,
    });
    if (!allowed) {
      throw new ForbiddenException('You are not authorized to access these messages.');
    }

    return this.inquiriesRepo.listMessages(inquiryId, user.id, query);
  }

  async sendMessage(
    inquiryId: string,
    user: AuthenticatedUser,
    dto: CreateMessageDto,
  ) {
    const body = normalizeMessageBody(dto.body);
    if (!body) {
      throw new BadRequestException('Message body cannot be empty.');
    }

    const inquiry = await this.inquiriesRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const accessTarget = {
      clientId: inquiry.clientId,
      recipientId: inquiry.recipientId,
      propertyOwnerId: inquiry.property?.ownerId,
    };

    if (!canAccessInquiry(user.id, user.role, accessTarget)) {
      throw new ForbiddenException('You are not authorized to send messages in this conversation.');
    }

    const moveToOpen =
      inquiry.status === InquiryStatus.NEW &&
      isRecipientOfInquiry(user.id, accessTarget);

    return this.inquiriesRepo.createMessageAndTouchInquiry({
      inquiryId,
      senderId: user.id,
      body,
      moveToOpen,
    });
  }
}
