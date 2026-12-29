import { ForbiddenException } from '@nestjs/common';
import { ApprovalStatus, InquiryStatus } from '@prisma/client';
import { DevelopersService } from './developers.service';
import { DevelopersRepository } from '../infrastructure/repositories';

describe('DevelopersService', () => {
  const devUser = { id: 'user-dev-1', email: 'dev@aqari.local', role: 'DEVELOPER' };
  const otherDevUser = { id: 'user-dev-2', email: 'dev2@aqari.local', role: 'DEVELOPER' };

  const baseProfile = {
    id: 'dev-1',
    userId: 'user-dev-1',
    companyName: 'شركة نجد للتطوير العمراني',
    companyLogo: null,
    companyDescription: 'Developer',
    contactEmail: 'dev@aqari.local',
    contactPhone: '+966500000202',
    website: null,
    address: 'الرياض',
    wafiLicenseNumber: 'WAFI-4402198',
    wafiExpiresAt: null,
    approvalStatus: ApprovalStatus.APPROVED,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 'user-dev-1',
      fullName: 'خالد التميمي',
      email: 'dev@aqari.local',
      phone: '+966500000202',
      avatarUrl: null,
      role: 'DEVELOPER',
    },
    _count: { projects: 12 },
  };

  let repo: jest.Mocked<DevelopersRepository>;
  let service: DevelopersService;

  beforeEach(() => {
    repo = {
      findByUserId: jest.fn(),
      findById: jest.fn(),
      createDefaultProfile: jest.fn(),
      updateProfile: jest.fn(),
      listDirectory: jest.fn(),
      getDashboardMetrics: jest.fn(),
      listInquiries: jest.fn(),
      findInquiryById: jest.fn(),
      updateInquiryStatus: jest.fn(),
    } as unknown as jest.Mocked<DevelopersRepository>;
    service = new DevelopersService(repo);
  });

  it('prevents another developer from editing someone else developer profile', async () => {
    repo.findById.mockResolvedValue(baseProfile as never);
    await expect(
      service.updateDeveloperProfileById('dev-1', otherDevUser, { companyName: 'Hijacked' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents developer from self-approving', async () => {
    await expect(
      service.updateApprovalStatus('dev-1', devUser, { approvalStatus: ApprovalStatus.APPROVED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('aggregates developer dashboard KPIs and marks demand insights indicative', async () => {
    repo.findByUserId.mockResolvedValue(baseProfile as never);
    repo.getDashboardMetrics.mockResolvedValue({
      totalProjects: 12,
      activeProjects: 9,
      underConstructionProjects: 3,
      totalProperties: 640,
      totalUnits: 640,
      availableUnits: 182,
      publishedProperties: 418,
      totalInquiries: 86,
      todayInquiries: 14,
      responseMinutesList: [15, 21],
      demandByDistrict: [
        {
          id: 'proj-1',
          name: 'ضاحية النرجس السكنية',
          city: 'الرياض',
          district: 'حي النرجس',
          _count: { inquiries: 22 },
        },
      ],
    });

    const summary = await service.getMyDashboard(devUser);
    expect(summary.publishedRate).toBe(65.3);
    expect(summary.avgResponseMinutes).toBe(18);
    expect(summary.demandInsights[0].isIndicative).toBe(true);
    expect(summary.demandDisclaimer).toContain('استرشادية');
  });

  it('denies updating inquiry owned by another developer project', async () => {
    repo.findInquiryById.mockResolvedValue({
      id: 'inq-9',
      project: { developer: { id: 'dev-1', userId: 'user-dev-1' } },
      property: null,
    } as never);
    await expect(
      service.updateInquiryStatus(otherDevUser, 'inq-9', { status: InquiryStatus.SCHEDULED }),
    ).rejects.toThrow(ForbiddenException);
  });
});
