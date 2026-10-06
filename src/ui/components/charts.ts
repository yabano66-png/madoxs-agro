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

export function renderBarChart(data: Array<{ label: string; value: number }>, options: {
  height?: number;
  barColor?: string;
  unit?: string;
} = {}): string {
  if (data.length === 0) return '';

  const height = options.height || 140;
  const barColor = options.barColor || 'var(--mx-brand-primary)';
  const unit = options.unit || '';
  const maxValue = Math.max(...data.map(d => d.value), 1);

  return `
    <div style="display: flex; align-items: flex-end; gap: 0.75rem; height: ${height}px; padding: 1rem 0; border-bottom: 1px solid var(--mx-border);" role="img" aria-label="Bar chart display">
      ${data.map(item => {
        const pct = Math.round((item.value / maxValue) * 100);
        return `
          <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.35rem; height: 100%; justify-content: flex-end;">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-heading); font-family: var(--mx-font-mono);">${item.value}${unit}</span>
            <div style="width: 100%; max-width: 38px; height: ${pct}%; background-color: ${barColor}; border-radius: 4px 4px 0 0; transition: height 0.3s ease;"></div>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); white-space: nowrap; text-overflow: ellipsis; overflow: hidden; max-width: 100%;">${item.label}</span>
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
        <span style="font-size: 1.1rem; font-weight: 800; color: var(--mx-text-heading);">${value}</span>
        ${options.label ? `<div style="font-size: 0.65rem; color: var(--mx-text-muted); text-transform: uppercase;">${options.label}</div>` : ''}
      </div>
    </div>
  `;
}
