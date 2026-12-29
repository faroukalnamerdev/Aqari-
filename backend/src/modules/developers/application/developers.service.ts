import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import {
  DeveloperDirectoryQueryDto,
  DeveloperInquiriesQueryDto,
  UpdateDeveloperApprovalDto,
  UpdateDeveloperInquiryStatusDto,
  UpdateDeveloperProfileDto,
} from './dto';
import { DevelopersRepository } from '../infrastructure/repositories';
import {
  calculateAverageResponseMinutes,
  calculatePortfolioPublishedRate,
  canChangeDeveloperApproval,
  canManageDeveloperProfile,
} from '../domain/rules';

@Injectable()
export class DevelopersService {
  constructor(private readonly developersRepo: DevelopersRepository) {}

  private formatProfile(profile: NonNullable<Awaited<ReturnType<DevelopersRepository['findById']>>>) {
    return {
      id: profile.id,
      userId: profile.userId,
      fullName: profile.user.fullName,
      companyName: profile.companyName,
      companyLogo: profile.companyLogo ?? profile.user.avatarUrl,
      companyDescription: profile.companyDescription,
      contactEmail: profile.contactEmail ?? profile.user.email,
      contactPhone: profile.contactPhone ?? profile.user.phone,
      website: profile.website,
      address: profile.address,
      wafiLicenseNumber: profile.wafiLicenseNumber,
      wafiExpiresAt: profile.wafiExpiresAt,
      approvalStatus: profile.approvalStatus,
      totalProjects: profile._count.projects,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  async ensureMyDeveloperProfile(user: AuthenticatedUser) {
    let profile = await this.developersRepo.findByUserId(user.id);
    if (!profile) {
      if (user.role !== 'DEVELOPER' && user.role !== 'ADMIN') {
        throw new ForbiddenException(
          'Only developers or administrators can access a developer profile.',
        );
      }
      profile = await this.developersRepo.createDefaultProfile(user.id);
    }
    return profile;
  }

  async listDevelopers(query: DeveloperDirectoryQueryDto, actor?: AuthenticatedUser) {
    const isAdmin = actor?.role === 'ADMIN';
    const result = await this.developersRepo.listDirectory(query, isAdmin);
    return {
      ...result,
      items: result.items.map((p) => ({
        id: p.id,
        userId: p.userId,
        companyName: p.companyName,
        companyLogo: p.companyLogo,
        companyDescription: p.companyDescription,
        contactEmail: p.contactEmail ?? p.user.email,
        contactPhone: p.contactPhone,
        website: p.website,
        address: p.address,
        wafiLicenseNumber: p.wafiLicenseNumber,
        approvalStatus: p.approvalStatus,
        totalProjects: p._count.projects,
      })),
    };
  }

  async getDeveloperById(id: string, actor?: AuthenticatedUser) {
    const profile = await this.developersRepo.findById(id);
    if (!profile) {
      throw new NotFoundException('Developer profile not found.');
    }

    const canViewPrivate =
      actor && (actor.role === 'ADMIN' || actor.id === profile.userId);
    if (profile.approvalStatus !== ApprovalStatus.APPROVED && !canViewPrivate) {
      throw new NotFoundException('Developer profile not found.');
    }

    return this.formatProfile(profile);
  }

  async getMyProfile(user: AuthenticatedUser) {
    const profile = await this.ensureMyDeveloperProfile(user);
    return this.formatProfile(profile);
  }

  async updateMyProfile(user: AuthenticatedUser, dto: UpdateDeveloperProfileDto) {
    const profile = await this.ensureMyDeveloperProfile(user);
    return this.performProfileUpdate(profile, user, dto);
  }

  async updateDeveloperProfileById(
    developerId: string,
    user: AuthenticatedUser,
    dto: UpdateDeveloperProfileDto,
  ) {
    const profile = await this.developersRepo.findById(developerId);
    if (!profile) {
      throw new NotFoundException('Developer profile not found.');
    }

    if (!canManageDeveloperProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You are not authorized to update this developer profile.');
    }

    return this.performProfileUpdate(profile, user, dto);
  }

  private async performProfileUpdate(
    profile: NonNullable<Awaited<ReturnType<DevelopersRepository['findById']>>>,
    user: AuthenticatedUser,
    dto: UpdateDeveloperProfileDto,
  ) {
    if (!canManageDeveloperProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You are not authorized to update this developer profile.');
    }

    const data: Prisma.DeveloperProfileUpdateInput = {};
    if (dto.companyName !== undefined) data.companyName = dto.companyName.trim();
    if (dto.companyLogo !== undefined) data.companyLogo = dto.companyLogo.trim();
    if (dto.companyDescription !== undefined) {
      data.companyDescription = dto.companyDescription.trim();
    }
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail.trim();
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone.trim();
    if (dto.website !== undefined) data.website = dto.website.trim();
    if (dto.address !== undefined) data.address = dto.address.trim();
    if (dto.wafiLicenseNumber !== undefined) {
      data.wafiLicenseNumber = dto.wafiLicenseNumber.trim();
    }
    if (dto.wafiExpiresAt !== undefined) {
      data.wafiExpiresAt = new Date(dto.wafiExpiresAt);
    }

    try {
      const updated = await this.developersRepo.updateProfile(profile.id, data);
      return this.formatProfile(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A developer profile with this WAFI license number already exists.',
        );
      }
      throw error;
    }
  }

  async updateApprovalStatus(
    developerId: string,
    user: AuthenticatedUser,
    dto: UpdateDeveloperApprovalDto,
  ) {
    if (!canChangeDeveloperApproval(user.role)) {
      throw new ForbiddenException(
        'Only administrators can change developer approval status.',
      );
    }

    const profile = await this.developersRepo.findById(developerId);
    if (!profile) {
      throw new NotFoundException('Developer profile not found.');
    }

    const updated = await this.developersRepo.updateProfile(profile.id, {
      approvalStatus: dto.approvalStatus,
    });
    return this.formatProfile(updated);
  }

  async getMyDashboard(user: AuthenticatedUser) {
    const profile = await this.ensureMyDeveloperProfile(user);
    const metrics = await this.developersRepo.getDashboardMetrics(profile.id);

    const demandInsights = metrics.demandByDistrict.map((proj) => ({
      id: proj.id,
      title: proj.name,
      subtitle: proj.district ? `${proj.district}، ${proj.city}` : proj.city,
      demandGrowthLabel: `${proj._count.inquiries} استفسار مسجل`,
      isIndicative: true as const,
    }));

    return {
      totalProjects: metrics.totalProjects,
      activeProjects: metrics.activeProjects,
      underConstructionProjects: metrics.underConstructionProjects,
      totalProperties: metrics.totalProperties,
      totalUnits: metrics.totalUnits,
      availableUnits: metrics.availableUnits,
      publishedProperties: metrics.publishedProperties,
      publishedRate: calculatePortfolioPublishedRate(
        metrics.publishedProperties,
        metrics.totalProperties,
      ),
      totalInquiries: metrics.totalInquiries,
      todayInquiries: metrics.todayInquiries,
      avgResponseMinutes: calculateAverageResponseMinutes(metrics.responseMinutesList),
      demandInsights,
      demandDisclaimer:
        'تنبيه: هذه الأرقام والمؤشرات هي تقديرات استرشادية مبنية على بيانات المنصة والذكاء الاصطناعي فقط، ولا تمثل توقعاً مضموناً للمبيعات أو التزاماً مالياً.',
    };
  }

  async getMyInquiries(user: AuthenticatedUser, query: DeveloperInquiriesQueryDto) {
    const profile = await this.ensureMyDeveloperProfile(user);
    const result = await this.developersRepo.listInquiries(profile.id, query);
    return {
      ...result,
      items: result.items.map((inq) => ({
        ...inq,
        budget: inq.budget != null ? Number(inq.budget) : null,
        property: inq.property
          ? { ...inq.property, price: Number(inq.property.price) }
          : null,
      })),
    };
  }

  async updateInquiryStatus(
    user: AuthenticatedUser,
    inquiryId: string,
    dto: UpdateDeveloperInquiryStatusDto,
  ) {
    const inquiry = await this.developersRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const ownerUserId =
      inquiry.project?.developer?.userId ??
      inquiry.property?.project?.developer?.userId ??
      null;

    if (!ownerUserId || !canManageDeveloperProfile(user.id, user.role, ownerUserId)) {
      throw new ForbiddenException('You are not authorized to update this inquiry.');
    }

    const updated = await this.developersRepo.updateInquiryStatus(inquiryId, dto.status);
    return {
      ...updated,
      budget: updated.budget != null ? Number(updated.budget) : null,
      property: updated.property
        ? { ...updated.property, price: Number(updated.property.price) }
        : null,
    };
  }
}
