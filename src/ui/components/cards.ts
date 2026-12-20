/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Card & Metric KPI System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Enterprise Dashboard KPI Cards with trends and comparisons
 * - Content & Section Cards
 * - Action Cards with Launch buttons
 */

import { renderIcon, type IconName } from '../icons.ts';
import { renderButton } from './buttons.ts';

export interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: string;
    direction: 'up' | 'down';
  };
  status?: 'success' | 'warning' | 'danger' | 'info';
  icon?: IconName;
}

export function renderKpiCard(props: KpiCardProps): string {
  const statusClass = props.status ? ` kpi-${props.status}` : '';
  const iconMarkup = props.icon ? `<span class="mx-kpi-icon-pill">${renderIcon(props.icon, { size: 18 })}</span>` : '';

  let trendMarkup = '';
  if (props.trend) {
    const isUp = props.trend.direction === 'up';
    const trendClass = isUp ? 'mx-trend-up' : 'mx-trend-down';
    const trendIcon = isUp ? renderIcon('trending-up', { size: 12 }) : renderIcon('trending-down', { size: 12 });
    trendMarkup = `<span class="mx-trend-badge ${trendClass}">${trendIcon} ${props.trend.value}</span>`;
  }

  return `
    <div class="mx-kpi-card${statusClass}">
      <div class="mx-kpi-header">
        <span class="mx-kpi-label">${props.label}</span>
        ${iconMarkup}
      </div>
      <div class="mx-kpi-value">${props.value}</div>
      <div class="mx-kpi-footer">
        ${trendMarkup}
        <span>${props.subtitle || ''}</span>
      </div>
    </div>
  `;
}

export interface CardProps {
  title?: string;
  subtitle?: string;
  icon?: IconName;
  actions?: string;
  content?: string;
  value?: string | number;
  status?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  className?: string;
}

export function renderCard(props: CardProps): string {
  if (props.content === undefined && props.value !== undefined) {
    return renderKpiCard({
      label: props.title || '',
      value: props.value,
      subtitle: props.subtitle,
      status: props.status && props.status !== 'neutral' ? props.status : undefined,
      icon: props.icon
    });
  }

  const hasHeader = props.title || props.actions;

  const headerMarkup = hasHeader ? `
    <div class="mx-card-header">
      <div>
        <h3 class="mx-card-title">
          ${props.icon ? renderIcon(props.icon, { size: 18 }) : ''}
          ${props.title || ''}
        </h3>
        ${props.subtitle ? `<div class="mx-card-subtitle">${props.subtitle}</div>` : ''}
      </div>
      ${props.actions ? `<div class="mx-card-actions">${props.actions}</div>` : ''}
    </div>
  ` : '';

  return `
    <div class="mx-card ${props.className || ''}">
      ${headerMarkup}
      <div class="mx-card-content">${props.content ?? ''}</div>
    </div>
  `;
}

export interface ActionCardProps {
  label: string;
  description: string;
  targetUrl: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  icon?: IconName;
}

export function renderActionCard(props: ActionCardProps): string {
  const priorityBadge = props.priority === 'HIGH'
    ? '<span class="mx-badge mx-badge-danger" style="margin-left: 0.5rem;">HIGH</span>'
    : '';

  return `
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 1rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background-color: var(--mx-surface); margin-bottom: 0.75rem; transition: var(--mx-trans-fast);">
      <div style="display: flex; align-items: flex-start; gap: 0.75rem;">
        <span style="color: var(--mx-brand-primary); margin-top: 0.2rem;">
          ${renderIcon(props.icon || 'arrow-up-right', { size: 18 })}
        </span>
        <div>
          <div style="font-weight: 700; color: var(--mx-text-heading); display: flex; align-items: center;">
            ${props.label} ${priorityBadge}
          </div>
          <div style="font-size: 0.84375rem; color: var(--mx-text-muted); margin-top: 0.2rem;">${props.description}</div>
        </div>
      </div>
      <div>
        ${renderButton({
          label: 'Launch',
          href: props.targetUrl,
          variant: 'primary',
          size: 'sm',
          icon: 'arrow-right',
          iconPosition: 'right'
        })}
      </div>
    </div>
  `;
}
