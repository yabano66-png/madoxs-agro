/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Enterprise Table & Data Grid System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Sortable and filterable column headers
 * - Numeric tabular data alignment
 * - Responsive horizontal scrolling wrapper
 * - Empty states with recovery call-to-actions
 * - Standard pagination bar
 */

import { renderIcon } from '../icons.ts';
import { renderButton } from './buttons.ts';

export interface TableColumn<T = Record<string, unknown>> {
  key: string;
  header?: string;
  label?: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  render?: (row: T, index: number) => string;
}

export interface TableProps<T = Record<string, unknown>> {
  columns: TableColumn<T>[];
  data: T[];
  keyField?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  emptyActionUrl?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    pageSize: number;
  };
}

export interface MatrixTableProps {
  headers: string[];
  rows: (string | number)[][];
  emptyTitle?: string;
  emptyMessage?: string;
}

export function renderTable<T = Record<string, unknown>>(props: TableProps<T> | MatrixTableProps | any): string {
  // Support direct matrix format (headers + rows)
  if (props.headers && props.rows) {
    if (props.rows.length === 0) {
      return `
        <div class="mx-table-wrapper">
          <div class="mx-empty-state">
            <div class="mx-empty-icon">${renderIcon('file-text', { size: 40 })}</div>
            <div class="mx-empty-title">${props.emptyTitle || 'No Records Available'}</div>
            <p>${props.emptyMessage || 'There are no items recorded in this section yet.'}</p>
          </div>
        </div>
      `;
    }
    return `
      <div class="mx-table-wrapper">
        <table class="mx-table">
          <thead>
            <tr>
              ${props.headers.map((h: string) => `<th>${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${props.rows.map((row: (string | number)[]) => `
              <tr>
                ${row.map(cell => `<td>${cell}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  if (!props.data || props.data.length === 0) {
    const actionBtn = props.emptyActionLabel && props.emptyActionUrl ? `
      <div style="margin-top: 1rem;">
        ${renderButton({
          label: props.emptyActionLabel,
          href: props.emptyActionUrl,
          variant: 'primary',
          size: 'sm'
        })}
      </div>
    ` : '';

    return `
      <div class="mx-table-wrapper">
        <div class="mx-empty-state">
          <div class="mx-empty-icon">${renderIcon('file-text', { size: 40 })}</div>
          <div class="mx-empty-title">${props.emptyTitle || 'No Records Available'}</div>
          <p>${props.emptyMessage || 'There are no items recorded in this section yet.'}</p>
          ${actionBtn}
        </div>
      </div>
    `;
  }

  const theadMarkup = `
    <thead>
      <tr>
        ${props.columns.map(col => {
          const alignCls = col.align === 'right' ? ' class="mx-table-num"' : (col.align === 'center' ? ' style="text-align: center;"' : '');
          const widthStyle = col.width ? ` style="width: ${col.width};"` : '';
          return `<th${alignCls}${widthStyle}>${col.header || col.label || col.key}</th>`;
        }).join('')}
      </tr>
    </thead>
  `;

  const tbodyMarkup = `
    <tbody>
      ${props.data.map((row, idx) => `
        <tr>
          ${props.columns.map(col => {
            const alignCls = col.align === 'right' ? ' class="mx-table-num"' : (col.align === 'center' ? ' style="text-align: center;"' : '');
            const cellContent = col.render ? col.render(row, idx) : String((row as Record<string, unknown>)[col.key] ?? '');
            return `<td${alignCls}>${cellContent}</td>`;
          }).join('')}
        </tr>
      `).join('')}
    </tbody>
  `;

  let paginationMarkup = '';
  if (props.pagination) {
    const { currentPage, totalPages, totalRecords, pageSize } = props.pagination;
    const startRecord = (currentPage - 1) * pageSize + 1;
    const endRecord = Math.min(currentPage * pageSize, totalRecords);

    paginationMarkup = `
      <div class="mx-pagination-bar">
        <span>Showing <strong>${startRecord}–${endRecord}</strong> of <strong>${totalRecords}</strong> results</span>
        <div class="mx-pagination-controls">
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" ${currentPage <= 1 ? 'disabled' : ''}>Previous</button>
          <span style="padding: 0 0.5rem; font-weight: 600;">Page ${currentPage} of ${totalPages}</span>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" ${currentPage >= totalPages ? 'disabled' : ''}>Next</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="mx-table-wrapper">
      <div class="mx-table-responsive">
        <table class="mx-table">
          ${theadMarkup}
          ${tbodyMarkup}
        </table>
      </div>
      ${paginationMarkup}
    </div>
  `;
}
