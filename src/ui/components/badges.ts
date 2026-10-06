/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Semantic Status & Badge System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Provides unified semantic badges for operations, transactions,
 * identity verification, and risk classifications.
 */

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  showDot?: boolean;
  className?: string;
}

export function renderBadge(props: BadgeProps): string {
  const tone = props.tone || 'neutral';
  const dot = props.showDot ? '<span class="mx-badge-dot"></span>' : '';
  const cls = ['mx-badge', `mx-badge-${tone}`, props.className || ''].filter(Boolean).join(' ');

  return `<span class="${cls}">${dot}${props.label}</span>`;
}

/**
 * Maps operational and financial domain statuses directly to semantic badges
 */
export function renderDomainStatusBadge(status: string): string {
  const s = (status || '').toUpperCase();

  // Success / Cleared / Verified
  if (['ACTIVE', 'COMPLETED', 'DISBURSED', 'DELIVERED', 'VERIFIED', 'PRIME_A', 'SIGNED', 'EXECUTED_CLEARED', 'UP'].includes(s)) {
    return renderBadge({ label: s.replace(/_/g, ' '), tone: 'success', showDot: true });
  }

  // Warning / In-flight / Pending
  if (['PENDING', 'WEIGHED', 'GRADED', 'PRICED', 'COMMITTED', 'ESCROW_RESERVED', 'IN_TRANSIT', 'GROWTH_B', 'SUBPRIME_B', 'IN_PROGRESS', 'OPEN'].includes(s)) {
    return renderBadge({ label: s.replace(/_/g, ' '), tone: 'warning', showDot: true });
  }

  // Danger / High-risk / Disputed
  if (['REJECTED', 'DISPUTED', 'CANCELLED', 'LOCKED', 'SUSPENDED', 'FAILED', 'HIGH_RISK_D', 'UNBANKABLE_D', 'CROP_FAILURE'].includes(s)) {
    return renderBadge({ label: s.replace(/_/g, ' '), tone: 'danger', showDot: true });
  }

  // Info / Specialized tiers
  if (s.startsWith('TIER_') || ['CAUTION_C', 'WATCHLIST_C', 'SPOT', 'FORWARD'].includes(s)) {
    return renderBadge({ label: s.replace(/_/g, ' '), tone: 'info', showDot: false });
  }

  // Default neutral
  return renderBadge({ label: s.replace(/_/g, ' '), tone: 'neutral', showDot: false });
}
