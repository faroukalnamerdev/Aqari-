import type { BadgeTone } from '../components/ui';

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'ACTIVE':
    case 'PUBLISHED':
    case 'RESOLVED':
      return 'success';
    case 'PENDING_VERIFICATION':
    case 'PENDING':
    case 'UNDER_REVIEW':
    case 'IN_PROGRESS':
      return 'warning';
    case 'SUSPENDED':
    case 'REJECTED':
    case 'OPEN':
      return 'danger';
    case 'DRAFT':
    case 'INACTIVE':
    case 'DISMISSED':
    case 'CLOSED':
    default:
      return 'neutral';
  }
}

export function formatCurrency(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(num);
}
