import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InquiryStatus, PropertyStatus } from '@prisma/client';
import { InquiriesService } from './inquiries.service';
import { InquiriesRepository } from '../infrastructure/repositories';

describe('InquiriesService & Messaging', () => {
  const buyer = { id: 'user-buyer', email: 'buyer@aqari.local', role: 'USER' };
  const owner = { id: 'user-owner', email: 'owner@aqari.local', role: 'BROKER' };
  const outsider = { id: 'user-outsider', email: 'other@aqari.local', role: 'USER' };
  const admin = { id: 'user-admin', email: 'admin@aqari.local', role: 'ADMIN' };

  const publishedProperty = {
    id: 'prop-1',
    code: 'AQ-4091',
    title: 'فيلا حي النرجس',
    price: '2850000',
    currency: 'SAR',
    city: 'الرياض',
    district: 'حي النرجس',
    imageUrl: null,
    ownerId: 'user-owner',
    status: PropertyStatus.PUBLISHED,
  };

  const baseInquiry = {
    id: 'inq-1',
    propertyId: 'prop-1',
    clientId: 'user-buyer',
    recipientId: 'user-owner',
    clientName: 'سارة القحطاني',
    clientEmail: 'buyer@aqari.local',
    clientPhone: '+966550000000',
    budget: '2900000',
    message: 'هل الفيلا متاحة للمعاينة؟',
    status: InquiryStatus.NEW,
    property: publishedProperty,
  };

  let repo: jest.Mocked<InquiriesRepository>;
  let service: InquiriesService;

  beforeEach(() => {
    repo = {
      findUserById: jest.fn(),
      findPropertyById: jest.fn(),
      createInquiryWithInitialMessage: jest.fn(),
      listAuthorizedInquiries: jest.fn(),
      findInquiryById: jest.fn(),
      updateInquiryStatus: jest.fn(),
      listMessages: jest.fn(),
      createMessageAndTouchInquiry: jest.fn(),
      isPublishedProperty: jest.fn(),
    } as unknown as jest.Mocked<InquiriesRepository>;
    service = new InquiriesService(repo);
  });

  it('rejects inquiry creation without propertyId or recipientId', async () => {
    await expect(
      service.createInquiry(buyer, { message: 'مرحباً' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects inquiry against an unpublished property', async () => {
    repo.findUserById.mockResolvedValue({ id: 'user-buyer', fullName: 'سارة', email: 'b@aqari.local', isActive: true } as never);
    repo.findPropertyById.mockResolvedValue({ ...publishedProperty, status: PropertyStatus.DRAFT } as never);

    await expect(
      service.createInquiry(buyer, { propertyId: 'prop-1', message: 'أرغب بالاستفسار' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('resolves recipient from property owner and creates inquiry with initial message', async () => {
    repo.findUserById
      .mockResolvedValueOnce({ id: 'user-buyer', fullName: 'سارة', email: 'buyer@aqari.local', phone: '055', isActive: true } as never)
      .mockResolvedValueOnce({ id: 'user-owner', fullName: 'فهد', email: 'owner@aqari.local', isActive: true } as never);
    repo.findPropertyById.mockResolvedValue(publishedProperty as never);
    repo.createInquiryWithInitialMessage.mockResolvedValue({ ...baseInquiry } as never);

    const created = await service.createInquiry(buyer, {
      propertyId: 'prop-1',
      message: 'هل الفيلا متاحة للمعاينة؟',
    });

    expect(created.property?.price).toBe(2850000);
    expect(repo.createInquiryWithInitialMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'user-buyer',
        recipientId: 'user-owner',
        propertyId: 'prop-1',
      }),
    );
  });

  it('blocks unauthorized users from reading conversation or messages', async () => {
    repo.findInquiryById.mockResolvedValue(baseInquiry as never);
    await expect(service.getInquiryById('inq-1', outsider)).rejects.toThrow(ForbiddenException);
    await expect(service.getMessages('inq-1', outsider, {})).rejects.toThrow(ForbiddenException);
    await expect(
      service.sendMessage('inq-1', outsider, { body: 'تطفل' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks sender (buyer) from changing recipient workflow status', async () => {
    repo.findInquiryById.mockResolvedValue(baseInquiry as never);
    await expect(
      service.updateInquiryStatus('inq-1', buyer, { status: InquiryStatus.CLOSED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows recipient or admin to update inquiry status', async () => {
    repo.findInquiryById.mockResolvedValue(baseInquiry as never);
    repo.updateInquiryStatus.mockResolvedValue({
      ...baseInquiry,
      status: InquiryStatus.SCHEDULED,
    } as never);

    const updatedByOwner = await service.updateInquiryStatus('inq-1', owner, {
      status: InquiryStatus.SCHEDULED,
    });
    expect(updatedByOwner.status).toBe(InquiryStatus.SCHEDULED);

    const updatedByAdmin = await service.updateInquiryStatus('inq-1', admin, {
      status: InquiryStatus.SCHEDULED,
    });
    expect(updatedByAdmin.status).toBe(InquiryStatus.SCHEDULED);
  });

  it('moves NEW inquiry to OPEN automatically when recipient replies', async () => {
    repo.findInquiryById.mockResolvedValue(baseInquiry as never);
    repo.createMessageAndTouchInquiry.mockResolvedValue({
      id: 'msg-2',
      inquiryId: 'inq-1',
      senderId: 'user-owner',
      body: 'نعم متاحة للمعاينة غداً',
    } as never);

    await service.sendMessage('inq-1', owner, { body: '  نعم متاحة للمعاينة غداً  ' });
    expect(repo.createMessageAndTouchInquiry).toHaveBeenCalledWith({
      inquiryId: 'inq-1',
      senderId: 'user-owner',
      body: 'نعم متاحة للمعاينة غداً',
      moveToOpen: true,
    });
  });

  it('rejects empty whitespace-only messages', async () => {
    await expect(
      service.sendMessage('inq-1', buyer, { body: '    ' }),
    ).rejects.toThrow(BadRequestException);
  });
});
