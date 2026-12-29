/**
 * Aqari AI — Prisma Seed Entry Point
 *
 * Idempotent bootstrap seeding controlled by SEED_BOOTSTRAP=true.
 * NOTE: Never hardcode real credentials in production; supply emails/password hashes via env vars.
 */
import { PrismaClient, Role, ApprovalStatus, PropertyType, PropertyPurpose, PropertyStatus, ProjectStatus, InquiryStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  if (process.env.SEED_BOOTSTRAP !== 'true') {
    console.log('SEED_BOOTSTRAP is not set to "true". Skipping seed.');
    return;
  }

  const brokerEmail = process.env.SEED_BROKER_EMAIL || 'broker@aqari.local';
  const developerEmail = process.env.SEED_DEVELOPER_EMAIL || 'developer@aqari.local';
  const clientEmail = process.env.SEED_CLIENT_EMAIL || 'client@aqari.local';
  const placeholderHash = process.env.SEED_PASSWORD_HASH || 'CHANGE_ME_BCRYPT_HASH';

  const brokerUser = await prisma.user.upsert({
    where: { email: brokerEmail },
    update: {},
    create: {
      email: brokerEmail,
      passwordHash: placeholderHash,
      fullName: 'فهد بن عبدالعزيز العتيبي',
      phone: '+966500000101',
      role: Role.BROKER,
    },
  });

  const brokerProfile = await prisma.brokerProfile.upsert({
    where: { userId: brokerUser.id },
    update: {},
    create: {
      userId: brokerUser.id,
      companyName: 'شركة آفاق الرياض العقارية',
      licenseNumber: 'FAL-1200018492',
      licenseExpiresAt: new Date('2027-11-24'),
      bio: 'وسيط عقاري مرخص متخصص في العقارات السكنية الفاخرة والمجمعات التجارية في شمال الرياض.',
      yearsOfExperience: 9,
      contactEmail: brokerEmail,
      contactPhone: '+966500000101',
      serviceAreas: ['شمال الرياض', 'حي الملقا', 'حي الياسمين', 'حي النرجس'],
      specializations: ['فلل سكنية فاخرة', 'مجمعات تجارية', 'أراضي استثمارية'],
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const developerUser = await prisma.user.upsert({
    where: { email: developerEmail },
    update: {},
    create: {
      email: developerEmail,
      passwordHash: placeholderHash,
      fullName: 'خالد بن سعود التميمي',
      phone: '+966500000202',
      role: Role.DEVELOPER,
    },
  });

  const developerProfile = await prisma.developerProfile.upsert({
    where: { userId: developerUser.id },
    update: {},
    create: {
      userId: developerUser.id,
      companyName: 'شركة نجد للتطوير العمراني',
      companyDescription: 'شركة تطوير عقاري رائدة متخصصة في المجمعات السكنية الذكية والمكاتب التجارية الحديثة.',
      contactEmail: developerEmail,
      contactPhone: '+966500000202',
      address: 'الرياض، حي الملقا، طريق أنس بن مالك',
      wafiLicenseNumber: 'WAFI-4402198',
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const clientUser = await prisma.user.upsert({
    where: { email: clientEmail },
    update: {},
    create: {
      email: clientEmail,
      passwordHash: placeholderHash,
      fullName: 'سارة المنصور',
      phone: '+966500000303',
      role: Role.USER,
    },
  });

  const project1 = await prisma.developmentProject.upsert({
    where: { code: 'DEV-9812' },
    update: {},
    create: {
      code: 'DEV-9812',
      developerId: developerProfile.id,
      name: 'ضاحية النرجس السكنية',
      location: 'شمال الرياض',
      city: 'الرياض',
      district: 'حي النرجس',
      description: 'مشروع تاون هاوس حديث بتصاميم عصرية وخدمات متكاملة.',
      status: ProjectStatus.ACTIVE,
      totalUnits: 40,
      availableUnits: 24,
      startingPrice: 1750000,
    },
  });

  const prop1 = await prisma.property.upsert({
    where: { code: 'AQ-4091' },
    update: {},
    create: {
      code: 'AQ-4091',
      title: 'فيلا مودرن زاوية — حي الملقا، الرياض',
      description: 'فيلا حديثة بتصميم معماري فاخر ومسبح خاص ومصعد.',
      type: PropertyType.VILLA,
      purpose: PropertyPurpose.SALE,
      status: PropertyStatus.PUBLISHED,
      price: 3850000,
      areaSqm: 450,
      bedrooms: 5,
      bathrooms: 6,
      city: 'الرياض',
      district: 'حي الملقا',
      aiMatchScore: 94,
      aiMatchNote: 'مطابقة 94% • اقتراح غير ملزم',
      ownerId: developerUser.id,
      brokerId: brokerProfile.id,
      projectId: project1.id,
    },
  });

  await prisma.inquiry.createMany({
    data: [
      {
        propertyId: prop1.id,
        projectId: project1.id,
        clientId: clientUser.id,
        clientName: 'سارة المنصور',
        clientEmail,
        clientPhone: '+966500000303',
        budget: 3900000,
        financingType: 'تمويل عقاري معتمد',
        message: 'أرغب في جدولة معاينة للفيلا هذا الأسبوع.',
        status: InquiryStatus.NEW,
        responseMinutes: 18,
      },
    ],
    skipDuplicates: true,
  });

  console.log('Bootstrap seed completed.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
