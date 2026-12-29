/**
 * Pure domain rules for Developer profiles and portfolio aggregation.
 */

export function canManageDeveloperProfile(
  actorUserId: string,
  actorRole: string,
  profileUserId: string,
): boolean {
  if (actorRole === 'ADMIN') return true;
  return actorRole === 'DEVELOPER' && actorUserId === profileUserId;
}

export function canChangeDeveloperApproval(actorRole: string): boolean {
  return actorRole === 'ADMIN';
}

export function calculatePortfolioPublishedRate(
  publishedProperties: number,
  totalProperties: number,
): number {
  if (totalProperties <= 0) return 0;
  return Math.round((publishedProperties / totalProperties) * 1000) / 10;
}

export function calculateAverageResponseMinutes(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && v >= 0);
  if (valid.length === 0) return null;
  return Math.round(valid.reduce((acc, v) => acc + v, 0) / valid.length);
}
