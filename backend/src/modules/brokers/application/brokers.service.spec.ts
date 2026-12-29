import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ApprovalStatus, InquiryStatus, PropertyStatus, PropertyType } from '@prisma/client';
import { BrokersService } from './brokers.service';
import { BrokersRepository } from '../infrastructure/repositories';

describe('BrokersService', () => {
  const brokerUser = { id: 'user-broker-1', email: 'b1@aqari.local', role: 'BROKER' };
  const otherBrokerUser = { id: 'user-broker-2', email: 'b2@aqari.local', role: 'BROKER' };
  const adminUser = { id: 'user-admin', email: 'admin@aqari.local', role: 'ADMIN' };

  const baseProfile = {
    id: 'broker-1',
    userId: 'user-broker-1',
    profileImage: null,
    companyName: 'Afaq Real Estate',
    licenseNumber: 'FAL-100',
    licenseExpiresAt: null,
    bio: 'Luxury broker',
    yearsOfExperience: 9,
    contactEmail: 'b1@aqari.local',
    contactPhone: '+966500000001',
    serviceAreas: ['حي الملقا'],
    specializations: ['فلل'],
    approvalStatus: ApprovalStatus.APPROVED,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 'user-broker-1',
      fullName: 'فهد العتيبي',
      email: 'b1@aqari.local',
      phone: '+966500000001',
      avatarUrl: null,
      role: 'BROKER',
    },
    _count: { managedProperties: 4 },
  };

  let repo: jest.Mocked<BrokersRepository>;
  let service: BrokersService;

  beforeEach(() => {
    repo = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
      createDefaultProfile: jest.fn(),
      updateProfile: jest.fn(),
      listDirectory: jest.fn(),
      getDashboardStats: jest.fn(),
      listManagedProperties: jest.fn(),
      findPropertyById: jest.fn(),
      createProperty: jest.fn(),
      updateProperty: jest.fn(),
      listBrokerInquiries: jest.fn(),
      findInquiryById: jest.fn(),
      updateInquiryStatus: jest.fn(),
    } as unknown as jest.Mocked<BrokersRepository>;
    service = new BrokersService(repo);
  });

  it('prevents another broker from updating someone else profile', async () => {
    repo.findById.mockResolvedValue(baseProfile as never);
    await expect(
      service.updateBrokerProfileById('broker-1', otherBrokerUser, { bio: 'Hack' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents non-admin brokers from changing approval status', async () => {
    await expect(
      service.updateApprovalStatus('broker-1', brokerUser, {
        approvalStatus: ApprovalStatus.APPROVED,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows admin to update broker approval status', async () => {
    repo.findById.mockResolvedValue(baseProfile as never);
    repo.updateProfile.mockResolvedValue({
      ...baseProfile,
      approvalStatus: ApprovalStatus.SUSPENDED,
    } as never);
    const updated = await service.updateApprovalStatus('broker-1', adminUser, {
      approvalStatus: ApprovalStatus.SUSPENDED,
    });
    expect(updated.approvalStatus).toBe(ApprovalStatus.SUSPENDED);
  });

  it('computes publishedRate and includes AI disclaimer in dashboard summary', async () => {
    repo.findByUserId.mockResolvedValue(baseProfile as never);
    repo.getDashboardStats.mockResolvedValue({
      managedProperties: 48,
      publishedListings: 34,
      pendingReview: 8,
      aiRecommendationsCount: 6,
      totalInquiries: 19,
      activeInquiries: 12,
      activeClients: 11,
    });
    const summary = await service.getMyDashboard(brokerUser);
    expect(summary.publishedRate).toBe(70.8);
    expect(summary.aiDisclaimer).toContain('غير ملزم');
  });

  it('prevents updating a property not managed by the broker', async () => {
    repo.findPropertyById.mockResolvedValue({
      id: 'prop-1',
      status: PropertyStatus.PUBLISHED,
      broker: { id: 'broker-1', userId: 'user-broker-1', companyName: 'Afaq' },
    } as never);
    await expect(
      service.updateManagedProperty(otherBrokerUser, 'prop-1', { status: PropertyStatus.PAUSED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid property status transitions for brokers', async () => {
    repo.findPropertyById.mockResolvedValue({
      id: 'prop-1',
      status: PropertyStatus.DRAFT,
      broker: { id: 'broker-1', userId: 'user-broker-1', companyName: 'Afaq' },
    } as never);
    await expect(
      service.updateManagedProperty(brokerUser, 'prop-1', { status: PropertyStatus.PUBLISHED }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates managed property linked to broker profile', async () => {
    repo.findByUserId.mockResolvedValue(baseProfile as never);
    repo.createProperty.mockResolvedValue({
      id: 'prop-new',
      code: 'AQ-1234',
      price: 2500000,
      status: PropertyStatus.PENDING,
      _count: { inquiries: 0 },
    } as never);

    const created = await service.createManagedProperty(brokerUser, {
      title: 'فيلا حديثة حي النرجس',
      type: PropertyType.VILLA,
      price: 2500000,
      city: 'الرياض',
      status: PropertyStatus.PUBLISHED, // broker cannot force PUBLISHED on create
    });

    expect(created.price).toBe(2500000);
    expect(repo.createProperty).toHaveBeenCalledWith(
      expect.objectContaining({
        brokerId: 'broker-1',
        ownerId: 'user-broker-1',
        status: PropertyStatus.PENDING,
      }),
    );
  });

  it('prevents updating inquiry status for another broker listing', async () => {
    repo.findInquiryById.mockResolvedValue({
      id: 'inq-1',
      property: { broker: { id: 'broker-1', userId: 'user-broker-1' } },
    } as never);
    await expect(
      service.updateInquiryStatus(otherBrokerUser, 'inq-1', { status: InquiryStatus.CLOSED }),
    ).rejects.toThrow(ForbiddenException);
  });
});
