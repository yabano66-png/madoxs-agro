/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Data Visualization Foundation
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Provides zero-dependency, lightweight, accessible SVG charts:
 * - Sparklines for KPI trend previews
 * - Bar charts for monthly harvest/procurement volumes
 * - Progress rings for storage capacity & FRI scores
 */

export function renderSparkline(values: number[], options: {
  width?: number;
  height?: number;
  color?: string;
} = {}): string {
  if (values.length < 2) return '';

  const width = options.width || 100;
  const height = options.height || 28;
  const color = options.color || 'var(--mx-brand-accent)';

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values.map((val, idx) => {
    const x = (idx / (values.length - 1)) * (width - 6) + 3;
    const y = height - 3 - ((val - min) / range) * (height - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true" style="overflow: visible;">
      <polyline fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${points}" />
    </svg>
  `;
}

export function renderBarChart(data: Array<{ label: string; value: number; color?: string }>, options: {
  height?: number;
  barColor?: string;
  unit?: string;
} = {}): string {
  if (data.length === 0) {
    return `
      <div style="padding: 2rem 1rem; text-align: center; color: var(--mx-text-muted); font-size: 0.84375rem;">
        Zero volume recorded for the selected reporting period.
      </div>
    `;
  }

  const height = options.height || 140;
  const defaultBarColor = options.barColor || 'var(--mx-brand-accent)';
  const unit = options.unit || '';
  const maxValue = Math.max(...data.map(d => d.value), 1);

  return `
    <div style="display: flex; align-items: flex-end; gap: 0.85rem; height: ${height}px; padding: 1.25rem 0 0.5rem 0; border-bottom: 1px solid var(--mx-border);" role="img" aria-label="Bar chart display">
      ${data.map(item => {
        const pct = Math.round((item.value / maxValue) * 100);
        const color = item.color || defaultBarColor;
        return `
          <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; height: 100%; justify-content: flex-end;">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-heading); font-family: var(--mx-font-mono); font-variant-numeric: tabular-nums;">${item.value}${unit}</span>
            <div style="width: 100%; max-width: 36px; height: ${pct}%; background-color: ${color}; border-radius: 4px 4px 0 0; transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 1px 2px rgba(0,0,0,0.06);" title="${item.label}: ${item.value}${unit}"></div>
            <span style="font-size: 0.75rem; font-weight: 500; color: var(--mx-text-muted); white-space: nowrap; text-overflow: ellipsis; overflow: hidden; max-width: 100%;">${item.label}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function renderProgressRing(value: number, max = 100, options: {
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
} = {}): string {
  const size = options.size || 80;
  const stroke = options.strokeWidth || 8;
  const color = options.color || 'var(--mx-brand-accent)';
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const offset = circumference - (pct / 100) * circumference;

  return `
    <div style="position: relative; width: ${size}px; height: ${size}px; display: inline-flex; align-items: center; justify-content: center;">
      <svg width="${size}" height="${size}" style="transform: rotate(-90deg);">
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="transparent" stroke="var(--mx-border)" stroke-width="${stroke}" />
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="transparent" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" stroke-linecap="round" />
      </svg>
      <div style="position: absolute; text-align: center;">
        <span style="font-size: 1.1rem; font-weight: 800; color: var(--mx-text-heading); font-family: var(--mx-font-mono);">${value}</span>
        ${options.label ? `<div style="font-size: 0.65rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase; letter-spacing: 0.04em;">${options.label}</div>` : ''}
      </div>
    </div>
  `;
}

/**
 * Zero-dependency SVG Donut Distribution Chart for multi-category shares
 */
export function renderDonutChart(data: Array<{ label: string; value: number; color?: string }>, options: {
  size?: number;
  thickness?: number;
  unit?: string;
  totalLabel?: string;
} = {}): string {
  if (data.length === 0) {
    return `
      <div style="padding: 2rem 1rem; text-align: center; color: var(--mx-text-muted); font-size: 0.84375rem;">
        No distribution data available for display.
      </div>
    `;
  }

  const size = options.size || 150;
  const thickness = options.thickness || 22;
  const unit = options.unit || '';
  const totalLabel = options.totalLabel || 'Total';
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;

  const defaultColors = [
    'var(--mx-brand-accent)',
    'var(--mx-brand-gold)',
    'var(--mx-brand-blue)',
    'var(--mx-brand-orange)',
    'var(--mx-brand-purple)',
    'var(--mx-brand-primary)'
  ];

  let accumulatedPercent = 0;
  const segments = data.map((item, idx) => {
    const pct = item.value / total;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedPercent * circumference;
    accumulatedPercent += pct;
    const color = item.color || defaultColors[idx % defaultColors.length];

    return `
      <circle
        cx="${size / 2}"
        cy="${size / 2}"
        r="${radius}"
        fill="transparent"
        stroke="${color}"
        stroke-width="${thickness}"
        stroke-dasharray="${strokeDasharray}"
        stroke-dashoffset="${strokeDashoffset}"
        stroke-linecap="butt"
      />
    `;
  }).join('');

  const legend = `
    <div style="display: flex; flex-direction: column; gap: 0.45rem; justify-content: center; min-width: 140px;">
      ${data.map((item, idx) => {
        const color = item.color || defaultColors[idx % defaultColors.length];
        const pct = Math.round((item.value / total) * 100);
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.8125rem; gap: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background-color: ${color}; flex-shrink: 0;"></span>
              <span style="color: var(--mx-text-body); white-space: nowrap; text-overflow: ellipsis; overflow: hidden; max-width: 105px;">${item.label}</span>
            </div>
            <div style="font-weight: 700; color: var(--mx-text-heading); font-family: var(--mx-font-mono); font-size: 0.75rem;">
              ${item.value}${unit} <span style="font-weight: 400; color: var(--mx-text-muted);">(${pct}%)</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  return `
    <div style="display: flex; align-items: center; justify-content: center; gap: 1.5rem; flex-wrap: wrap; padding: 0.75rem 0;">
      <div style="position: relative; width: ${size}px; height: ${size}px; flex-shrink: 0;">
        <svg width="${size}" height="${size}" style="transform: rotate(-90deg); overflow: visible;">
          <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="transparent" stroke="var(--mx-border)" stroke-width="${thickness}" />
          ${segments}
        </svg>
        <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; text-align: center;">
          <span style="font-size: 1.15rem; font-weight: 800; color: var(--mx-text-heading); line-height: 1.1; font-family: var(--mx-font-mono);">${total}${unit}</span>
          <span style="font-size: 0.625rem; font-weight: 600; text-transform: uppercase; color: var(--mx-text-muted); letter-spacing: 0.05em;">${totalLabel}</span>
        </div>
      </div>
      ${legend}
    </div>
  `;
}
