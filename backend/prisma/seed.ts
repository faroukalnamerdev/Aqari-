/**
 * Aqari AI — Prisma Seed Entry Point (Skeleton)
 *
 * NOTE: Do NOT hardcode permanent demo data as a source of truth.
 * Any bootstrap accounts/reference data must be supplied via environment variables
 * or controlled fixtures only when explicitly requested.
 */

async function main(): Promise<void> {
  // TODO: Implement optional idempotent bootstrap seeding driven by env vars.
  console.log('Seed skeleton executed. No records created.');
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
