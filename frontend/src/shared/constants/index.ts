import type { Role } from '../types';

export const STORAGE_KEYS = {
  REFRESH_TOKEN: 'aqari_refresh_token',
} as const;

export const ROLE_LABELS: Record<Role, string> = {
  BUYER: 'Buyer',
  OWNER: 'Property Owner',
  BROKER: 'Broker',
  DEVELOPER: 'Developer',
  ADMIN: 'Administrator',
};

export const ROLE_HOME_ROUTES: Record<Role, string> = {
  BUYER: '/properties',
  OWNER: '/owner/dashboard',
  BROKER: '/broker',
  DEVELOPER: '/developer',
  ADMIN: '/admin',
};

export interface NavItem {
  label: string;
  to: string;
  roles?: Role[];
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Properties', to: '/properties' },
  { label: 'Add Property', to: '/properties/new', roles: ['OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'] },
  { label: 'AI Valuation', to: '/ai-valuation', roles: ['BUYER', 'OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'] },
  { label: 'Favorites', to: '/favorites-compare', roles: ['BUYER', 'OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'] },
  { label: 'Inquiries', to: '/inquiries', roles: ['BUYER', 'OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'] },
  { label: 'Owner Dashboard', to: '/owner/dashboard', roles: ['OWNER', 'BROKER', 'DEVELOPER', 'ADMIN'] },
  { label: 'Broker Dashboard', to: '/broker', roles: ['BROKER', 'ADMIN'] },
  { label: 'Developer Portal', to: '/developer', roles: ['DEVELOPER', 'ADMIN'] },
  { label: 'Admin Panel', to: '/admin', roles: ['ADMIN'] },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Overview', to: '/admin' },
  { label: 'Users', to: '/admin/users' },
  { label: 'Property Moderation', to: '/admin/moderation' },
  { label: 'Reported Listings', to: '/admin/reports' },
  { label: 'Complaints', to: '/admin/complaints' },
  { label: 'Audit Logs', to: '/admin/audit-logs' },
  { label: 'System Settings', to: '/admin/settings' },
];
