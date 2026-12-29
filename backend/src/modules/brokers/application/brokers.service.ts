import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, Prisma, PropertyStatus } from '@prisma/client';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import {
  BrokerDirectoryQueryDto,
  BrokerInquiriesQueryDto,
  BrokerPropertiesQueryDto,
  CreateBrokerPropertyDto,
  UpdateBrokerApprovalDto,
  UpdateBrokerInquiryStatusDto,
  UpdateBrokerProfileDto,
  UpdateBrokerPropertyDto,
} from './dto';
import { BrokersRepository } from '../infrastructure/repositories';
import {
  calculatePublishedRate,
  canChangeApprovalStatus,
  canManageBrokerProfile,
  canManageBrokerProperty,
  isAllowedBrokerStatusTransition,
  sanitizeStringList,
  validateYearsOfExperience,
} from '../domain/rules';

@Injectable()
export class BrokersService {
  constructor(private readonly brokersRepo: BrokersRepository) {}

  private formatProfile(profile: NonNullable<Awaited<ReturnType<BrokersRepository['findById']>>>) {
    return {
      id: profile.id,
      userId: profile.userId,
      fullName: profile.user.fullName,
      email: profile.user.email,
      phone: profile.user.phone,
      profileImage: profile.profileImage ?? profile.user.avatarUrl,
      companyName: profile.companyName,
      licenseNumber: profile.licenseNumber,
      licenseExpiresAt: profile.licenseExpiresAt,
      bio: profile.bio,
      yearsOfExperience: profile.yearsOfExperience,
      contactEmail: profile.contactEmail ?? profile.user.email,
      contactPhone: profile.contactPhone ?? profile.user.phone,
      serviceAreas: profile.serviceAreas,
      specializations: profile.specializations,
      approvalStatus: profile.approvalStatus,
      managedPropertiesCount: profile._count.managedProperties,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  private formatProperty(property: Record<string, unknown> & { price: unknown; inquiries?: Array<Record<string, unknown> & { budget?: unknown }> }) {
    return {
      ...property,
      price: Number(property.price),
      inquiries: property.inquiries?.map((inq) => ({
        ...inq,
        budget: inq.budget != null ? Number(inq.budget) : null,
      })),
    };
  }

  private async ensureMyBrokerProfile(user: AuthenticatedUser) {
    let profile = await this.brokersRepo.findByUserId(user.id);
    if (!profile) {
      if (user.role !== 'BROKER' && user.role !== 'ADMIN') {
        throw new ForbiddenException('Only brokers or administrators can access a broker profile.');
      }
      profile = await this.brokersRepo.createDefaultProfile(user.id);
    }
    return profile;
  }

  async listBrokers(query: BrokerDirectoryQueryDto, actor?: AuthenticatedUser) {
    const isAdmin = actor?.role === 'ADMIN';
    const result = await this.brokersRepo.listDirectory(query, isAdmin);
    return {
      ...result,
      items: result.items.map((p) => ({
        id: p.id,
        userId: p.userId,
        fullName: p.user.fullName,
        profileImage: p.profileImage ?? p.user.avatarUrl,
        companyName: p.companyName,
        licenseNumber: p.licenseNumber,
        bio: p.bio,
        yearsOfExperience: p.yearsOfExperience,
        contactEmail: p.contactEmail ?? p.user.email,
        contactPhone: p.contactPhone ?? p.user.phone,
        serviceAreas: p.serviceAreas,
        specializations: p.specializations,
        approvalStatus: p.approvalStatus,
        managedPropertiesCount: p._count.managedProperties,
      })),
    };
  }

  async getBrokerById(id: string, actor?: AuthenticatedUser) {
    const profile = await this.brokersRepo.findById(id);
    if (!profile) {
      throw new NotFoundException('Broker profile not found.');
    }

    const canViewPrivate =
      actor && (actor.role === 'ADMIN' || actor.id === profile.userId);
    if (profile.approvalStatus !== ApprovalStatus.APPROVED && !canViewPrivate) {
      throw new NotFoundException('Broker profile not found.');
    }

    return this.formatProfile(profile);
  }

  async getMyProfile(user: AuthenticatedUser) {
    const profile = await this.ensureMyBrokerProfile(user);
    return this.formatProfile(profile);
  }

  async updateMyProfile(user: AuthenticatedUser, dto: UpdateBrokerProfileDto) {
    const profile = await this.ensureMyBrokerProfile(user);
    return this.performProfileUpdate(profile, user, dto);
  }

  async updateBrokerProfileById(
    brokerId: string,
    user: AuthenticatedUser,
    dto: UpdateBrokerProfileDto,
  ) {
    const profile = await this.brokersRepo.findById(brokerId);
    if (!profile) {
      throw new NotFoundException('Broker profile not found.');
    }

    if (!canManageBrokerProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You are not authorized to update this broker profile.');
    }

    return this.performProfileUpdate(profile, user, dto);
  }

  private async performProfileUpdate(
    profile: NonNullable<Awaited<ReturnType<BrokersRepository['findById']>>>,
    user: AuthenticatedUser,
    dto: UpdateBrokerProfileDto,
  ) {
    if (!canManageBrokerProfile(user.id, user.role, profile.userId)) {
      throw new ForbiddenException('You are not authorized to update this broker profile.');
    }

    if (!validateYearsOfExperience(dto.yearsOfExperience)) {
      throw new BadRequestException('Years of experience must be an integer between 0 and 70.');
    }

    const data: Prisma.BrokerProfileUpdateInput = {};
    if (dto.profileImage !== undefined) data.profileImage = dto.profileImage;
    if (dto.companyName !== undefined) data.companyName = dto.companyName.trim();
    if (dto.licenseNumber !== undefined) data.licenseNumber = dto.licenseNumber.trim();
    if (dto.licenseExpiresAt !== undefined) {
      data.licenseExpiresAt = new Date(dto.licenseExpiresAt);
    }
    if (dto.bio !== undefined) data.bio = dto.bio.trim();
    if (dto.yearsOfExperience !== undefined) data.yearsOfExperience = dto.yearsOfExperience;
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail.trim();
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone.trim();

    const areas = sanitizeStringList(dto.serviceAreas);
    if (areas !== undefined) data.serviceAreas = areas;

    const specs = sanitizeStringList(dto.specializations);
    if (specs !== undefined) data.specializations = specs;

    try {
      const updated = await this.brokersRepo.updateProfile(
        profile.id,
        profile.userId,
        data,
        dto.fullName?.trim(),
      );
      return this.formatProfile(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A broker profile with this license number already exists.');
      }
      throw error;
    }
  }

  async updateApprovalStatus(
    brokerId: string,
    user: AuthenticatedUser,
    dto: UpdateBrokerApprovalDto,
  ) {
    if (!canChangeApprovalStatus(user.role)) {
      throw new ForbiddenException('Only administrators can change broker approval status.');
    }

    const profile = await this.brokersRepo.findById(brokerId);
    if (!profile) {
      throw new NotFoundException('Broker profile not found.');
    }

    const updated = await this.brokersRepo.updateProfile(profile.id, profile.userId, {
      approvalStatus: dto.approvalStatus,
    });
    return this.formatProfile(updated);
  }

  async getMyDashboard(user: AuthenticatedUser) {
    const profile = await this.ensureMyBrokerProfile(user);
    const stats = await this.brokersRepo.getDashboardStats(profile.id);
    return {
      ...stats,
      publishedRate: calculatePublishedRate(stats.publishedListings, stats.managedProperties),
      aiDisclaimer:
        'شارات المطابقة الذكية هي اقتراح غير ملزم لدعم قرار الوسيط فقط.',
    };
  }

  async getMyProperties(user: AuthenticatedUser, query: BrokerPropertiesQueryDto) {
    const profile = await this.ensureMyBrokerProfile(user);
    const result = await this.brokersRepo.listManagedProperties(profile.id, query);
    return {
      ...result,
      items: result.items.map((item) => this.formatProperty(item)),
    };
  }

  async getMyPropertyById(user: AuthenticatedUser, propertyId: string) {
    const property = await this.brokersRepo.findPropertyById(propertyId);
    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    if (!canManageBrokerProperty(user.id, user.role, property.broker?.userId ?? null)) {
      throw new ForbiddenException('You are not authorized to view this managed property.');
    }

    return this.formatProperty(property);
  }

  async createManagedProperty(user: AuthenticatedUser, dto: CreateBrokerPropertyDto) {
    const profile = await this.ensureMyBrokerProfile(user);
    const code = `AQ-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;

    const allowedInitialStatus: PropertyStatus[] = [
      PropertyStatus.DRAFT,
      PropertyStatus.PENDING,
    ];
    const initialStatus =
      user.role === 'ADMIN'
        ? (dto.status ?? PropertyStatus.PENDING)
        : allowedInitialStatus.includes(dto.status ?? PropertyStatus.PENDING)
          ? (dto.status ?? PropertyStatus.PENDING)
          : PropertyStatus.PENDING;

    const created = await this.brokersRepo.createProperty({
      code,
      title: dto.title.trim(),
      description: dto.description?.trim(),
      type: dto.type,
      purpose: dto.purpose ?? 'SALE',
      status: initialStatus,
      price: dto.price,
      areaSqm: dto.areaSqm,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      city: dto.city.trim(),
      district: dto.district?.trim(),
      address: dto.address?.trim(),
      imageUrl: dto.imageUrl?.trim(),
      ownerId: user.id,
      brokerId: profile.id,
    });

    return this.formatProperty(created);
  }

  async updateManagedProperty(
    user: AuthenticatedUser,
    propertyId: string,
    dto: UpdateBrokerPropertyDto,
  ) {
    const property = await this.brokersRepo.findPropertyById(propertyId);
    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    if (!canManageBrokerProperty(user.id, user.role, property.broker?.userId ?? null)) {
      throw new ForbiddenException('You are not authorized to modify this managed property.');
    }

    if (
      dto.status &&
      !isAllowedBrokerStatusTransition(property.status, dto.status, user.role)
    ) {
      throw new BadRequestException(
        `Invalid status transition from ${property.status} to ${dto.status}.`,
      );
    }

    const data: Prisma.PropertyUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.purpose !== undefined) data.purpose = dto.purpose;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.areaSqm !== undefined) data.areaSqm = dto.areaSqm;
    if (dto.bedrooms !== undefined) data.bedrooms = dto.bedrooms;
    if (dto.bathrooms !== undefined) data.bathrooms = dto.bathrooms;
    if (dto.city !== undefined) data.city = dto.city.trim();
    if (dto.district !== undefined) data.district = dto.district.trim();
    if (dto.address !== undefined) data.address = dto.address.trim();
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl.trim();

    const updated = await this.brokersRepo.updateProperty(propertyId, data);
    return this.formatProperty(updated);
  }

  async getMyInquiries(user: AuthenticatedUser, query: BrokerInquiriesQueryDto) {
    const profile = await this.ensureMyBrokerProfile(user);
    const result = await this.brokersRepo.listBrokerInquiries(profile.id, query);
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
    dto: UpdateBrokerInquiryStatusDto,
  ) {
    const inquiry = await this.brokersRepo.findInquiryById(inquiryId);
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }

    const brokerOwnerUserId = inquiry.property?.broker?.userId ?? null;
    if (!canManageBrokerProperty(user.id, user.role, brokerOwnerUserId)) {
      throw new ForbiddenException('You are not authorized to update this inquiry.');
    }

    const updated = await this.brokersRepo.updateInquiryStatus(inquiryId, dto.status);
    return {
      ...updated,
      budget: updated.budget != null ? Number(updated.budget) : null,
      property: updated.property
        ? { ...updated.property, price: Number(updated.property.price) }
        : null,
    };
  }
}
