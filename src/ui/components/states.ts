/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Loading, Empty & Error States
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderIcon } from '../icons.ts';
import { renderButton } from './buttons.ts';

export function renderCardSkeleton(): string {
  return `
    <div class="mx-card">
      <div class="mx-skeleton" style="height: 1.25rem; width: 40%; margin-bottom: 1rem;"></div>
      <div class="mx-skeleton" style="height: 2.25rem; width: 60%; margin-bottom: 0.75rem;"></div>
      <div class="mx-skeleton" style="height: 0.85rem; width: 75%;"></div>
    </div>
  `;
}

export function renderTableSkeleton(rows = 5): string {
  return `
    <div class="mx-table-wrapper" style="padding: 1rem;">
      <div class="mx-skeleton" style="height: 2rem; width: 100%; margin-bottom: 0.75rem;"></div>
      ${Array.from({ length: rows }).map(() => `
        <div class="mx-skeleton" style="height: 1.5rem; width: 100%; margin-bottom: 0.5rem;"></div>
      `).join('')}
    </div>
  `;
}

export function renderEmptyState(params: {
  title: string;
  description: string;
  actionLabel?: string;
  actionUrl?: string;
}): string {
  return `
    <div class="mx-empty-state">
      <div class="mx-empty-icon">${renderIcon('file-text', { size: 48 })}</div>
      <div class="mx-empty-title">${params.title}</div>
      <p style="max-width: 440px; margin: 0 auto 1.5rem auto;">${params.description}</p>
      ${params.actionLabel && params.actionUrl ? renderButton({
        label: params.actionLabel,
        href: params.actionUrl,
        variant: 'primary',
        size: 'sm'
      }) : ''}
    </div>
  `;
}

export function renderPermissionDeniedState(message?: string): string {
  return `
    <div class="mx-empty-state" style="padding: 4rem 1rem;">
      <div class="mx-empty-icon" style="color: var(--mx-danger-solid);">${renderIcon('lock', { size: 48 })}</div>
      <div class="mx-empty-title">Access Denied</div>
      <p style="max-width: 480px; margin: 0 auto 1.5rem auto;">
        ${message || 'You do not hold the required system privileges or role membership to inspect this workspace.'}
      </p>
      ${renderButton({
        label: 'Return to Dashboard',
        href: '/dashboard',
        variant: 'secondary',
        size: 'sm'
      })}
    </div>
  `;
}
