import {
  BrokerApprovalStatus,
  InquiryStatus,
  PrismaClient,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
  ReportStatus,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Aqari AI — NON-PRODUCTION Demo Seed Script (Local Testing / Defense Only)
 *
 * WARNING:
 * - Strictly refuses to execute when NODE_ENV === 'production'.
 * - Never hardcodes real passwords or credentials.
 * - Reads passwords from environment variables:
 *     SEED_ADMIN_PASSWORD  (required to seed demo ADMIN user)
 *     SEED_DEMO_PASSWORD   (required to seed demo non-admin users)
 * - Uses deterministic UUIDs + upsert so repeated runs are idempotent.
 */
const prisma = new PrismaClient();

const DEMO_IDS = {
  admin: '00000000-0000-4000-8000-000000000001',
  owner: '00000000-0000-4000-8000-000000000002',
  broker: '00000000-0000-4000-8000-000000000003',
  developer: '00000000-0000-4000-8000-000000000004',
  buyer: '00000000-0000-4000-8000-000000000005',
  brokerProfile: '00000000-0000-4000-8100-000000000001',
  developerProfile: '00000000-0000-4000-8100-000000000002',
  propertyPublished: '00000000-0000-4000-8200-000000000001',
  propertyPending: '00000000-0000-4000-8200-000000000002',
  propertyImage: '00000000-0000-4000-8300-000000000001',
  inquiry: '00000000-0000-4000-8400-000000000001',
  valuation: '00000000-0000-4000-8500-000000000001',
  report: '00000000-0000-4000-8600-000000000001',
  auditLog: '00000000-0000-4000-8700-000000000001',
} as const;

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to execute non-production demo seed when NODE_ENV=production.');
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const demoPassword = process.env.SEED_DEMO_PASSWORD;

  if (!adminPassword || !demoPassword) {
    console.log(
      '[NON-PRODUCTION SEED] Skipped: set SEED_ADMIN_PASSWORD and SEED_DEMO_PASSWORD in your local .env before running `npx prisma db seed`.',
    );
    return;
  }

  if (adminPassword.length < 8 || demoPassword.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD and SEED_DEMO_PASSWORD must each be at least 8 characters.');
  }

  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(demoPassword, 12),
  ]);

  // 1. Demo Users (one per active account role; GUEST represents unauthenticated visitors)
  await prisma.user.upsert({
    where: { email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || 'admin.demo@aqari.local' },
    update: {},
    create: {
      id: DEMO_IDS.admin,
      full_name: 'Demo System Admin',
      email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || 'admin.demo@aqari.local',
      phone: '+966500000001',
      password_hash: adminHash,
      role: Role.ADMIN,
      is_active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'owner.demo@aqari.local' },
    update: {},
    create: {
      id: DEMO_IDS.owner,
      full_name: 'Demo Property Owner',
      email: 'owner.demo@aqari.local',
      phone: '+966500000002',
      password_hash: demoHash,
      role: Role.OWNER,
      is_active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'broker.demo@aqari.local' },
    update: {},
    create: {
      id: DEMO_IDS.broker,
      full_name: 'Demo Real Estate Broker',
      email: 'broker.demo@aqari.local',
      phone: '+966500000003',
      password_hash: demoHash,
      role: Role.BROKER,
      is_active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'developer.demo@aqari.local' },
    update: {},
    create: {
      id: DEMO_IDS.developer,
      full_name: 'Demo Property Developer',
      email: 'developer.demo@aqari.local',
      phone: '+966500000004',
      password_hash: demoHash,
      role: Role.DEVELOPER,
      is_active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'buyer.demo@aqari.local' },
    update: {},
    create: {
      id: DEMO_IDS.buyer,
      full_name: 'Demo Buyer / Tenant',
      email: 'buyer.demo@aqari.local',
      phone: '+966500000005',
      password_hash: demoHash,
      role: Role.BUYER_TENANT,
      is_active: true,
    },
  });

  // 2. Broker & Developer Profiles
  await prisma.brokerProfile.upsert({
    where: { user_id: DEMO_IDS.broker },
    update: {},
    create: {
      id: DEMO_IDS.brokerProfile,
      user_id: DEMO_IDS.broker,
      service_areas: ['Riyadh', 'Jeddah'],
      specializations: ['Residential Villas', 'Apartments'],
      experience_years: 6,
      license_number: 'DEMO-LIC-001',
      approval_status: BrokerApprovalStatus.APPROVED,
    },
  });

  await prisma.developerProfile.upsert({
    where: { user_id: DEMO_IDS.developer },
    update: {},
    create: {
      id: DEMO_IDS.developerProfile,
      user_id: DEMO_IDS.developer,
      company_name: 'Demo Skyline Developments',
      commercial_registration: 'DEMO-CR-001',
      verified_status: true,
    },
  });

  // 3. Demo Properties (1 PUBLISHED, 1 PENDING for moderation demo)
  await prisma.property.upsert({
    where: { id: DEMO_IDS.propertyPublished },
    update: {},
    create: {
      id: DEMO_IDS.propertyPublished,
      owner_id: DEMO_IDS.owner,
      title: '[DEMO] Modern Family Villa — Al Yasmin',
      description: 'Non-production sample listing for local testing and project defense.',
      purpose: PropertyPurpose.SALE,
      property_type: PropertyType.VILLA,
      price: '2400000.00',
      currency: 'SAR',
      area_sqm: '380.00',
      rooms: 5,
      age_years: 2,
      location_city: 'Riyadh',
      location_district: 'Al Yasmin',
      status: PropertyStatus.PUBLISHED,
    },
  });

  await prisma.property.upsert({
    where: { id: DEMO_IDS.propertyPending },
    update: {},
    create: {
      id: DEMO_IDS.propertyPending,
      owner_id: DEMO_IDS.owner,
      title: '[DEMO] City Center Apartment — Pending Review',
      description: 'Non-production sample apartment awaiting admin moderation approval.',
      purpose: PropertyPurpose.RENT,
      property_type: PropertyType.APARTMENT,
      price: '65000.00',
      currency: 'SAR',
      area_sqm: '145.00',
      rooms: 3,
      age_years: 1,
      location_city: 'Jeddah',
      location_district: 'Al Rawdah',
      status: PropertyStatus.PENDING,
    },
  });

  // 4. Demo Property Image metadata
  await prisma.propertyImage.upsert({
    where: { id: DEMO_IDS.propertyImage },
    update: {},
    create: {
      id: DEMO_IDS.propertyImage,
      property_id: DEMO_IDS.propertyPublished,
      url: '/uploads/properties/demo-villa-main.jpg',
      mime_type: 'image/jpeg',
      size_bytes: 245760,
      is_primary: true,
    },
  });

  // 5. Demo Favorite
  await prisma.favorite.upsert({
    where: {
      user_id_property_id: {
        user_id: DEMO_IDS.buyer,
        property_id: DEMO_IDS.propertyPublished,
      },
    },
    update: {},
    create: {
      user_id: DEMO_IDS.buyer,
      property_id: DEMO_IDS.propertyPublished,
    },
  });

  // 6. Demo Inquiry
  await prisma.inquiry.upsert({
    where: { id: DEMO_IDS.inquiry },
    update: {},
    create: {
      id: DEMO_IDS.inquiry,
      property_id: DEMO_IDS.propertyPublished,
      sender_id: DEMO_IDS.buyer,
      receiver_id: DEMO_IDS.owner,
      message: '[DEMO] Is this villa available for viewing this weekend?',
      status: InquiryStatus.OPEN,
    },
  });

  // 7. Demo AI Valuation
  await prisma.aiValuation.upsert({
    where: { id: DEMO_IDS.valuation },
    update: {},
    create: {
      id: DEMO_IDS.valuation,
      user_id: DEMO_IDS.buyer,
      property_id: DEMO_IDS.propertyPublished,
      estimated_min: '2250000.00',
      estimated_max: '2550000.00',
      currency: 'SAR',
      confidence_score: '0.8400',
      model_version: 'demo-v1.0',
      disclaimer_acknowledged: true,
      inputs_json: {
        city: 'Riyadh',
        district: 'Al Yasmin',
        area_sqm: 380,
        rooms: 5,
        age_years: 2,
      },
    },
  });

  // 8. Demo Report
  await prisma.report.upsert({
    where: { id: DEMO_IDS.report },
    update: {},
    create: {
      id: DEMO_IDS.report,
      reporter_id: DEMO_IDS.buyer,
      property_id: DEMO_IDS.propertyPending,
      reason: '[DEMO] Sample report for moderation queue verification',
      status: ReportStatus.OPEN,
    },
  });

  // 9. Demo Audit Log
  await prisma.auditLog.upsert({
    where: { id: DEMO_IDS.auditLog },
    update: {},
    create: {
      id: DEMO_IDS.auditLog,
      admin_id: DEMO_IDS.admin,
      action: 'DEMO_SEED_INITIALIZED',
      target_entity: 'System',
      target_id: 'local-dev',
      metadata_json: { non_production: true },
    },
  });

  console.log('[NON-PRODUCTION SEED] Completed idempotent demo seed successfully.');
}

main()
  .catch((error) => {
    console.error('[NON-PRODUCTION SEED] Failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
