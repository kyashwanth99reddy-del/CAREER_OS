import type {ApplicationStage, JobApplication} from '../types/career';

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  if (amount >= 1000) {
    return `$${Math.round(amount / 1000)}K`;
  }
  return formatCurrency(amount);
}

export function getTotalCompensation(app: Pick<JobApplication, 'compensationBase' | 'compensationEquity' | 'compensationBonus'>): number {
  return (app.compensationBase || 0) + (app.compensationEquity || 0) + (app.compensationBonus || 0);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
}

export const STAGE_ORDER: ApplicationStage[] = [
  'Offer',
  'Interviewing',
  'Applied',
  'Saved',
  'Archived',
];
