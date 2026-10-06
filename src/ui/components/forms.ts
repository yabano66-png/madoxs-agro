/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Form Input & Field System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements standard, accessible form controls:
 * - Text, Email, Password (with toggle)
 * - Currency (NGN/USD prefix)
 * - Number & Percentage
 * - Select dropdowns
 * - Textarea
 * - Checkboxes & Switches
 * - 6-Digit OTP Box Grid
 */

import { renderIcon } from '../icons.ts';

export interface FieldBaseProps {
  id: string;
  name?: string;
  label?: string;
  helpText?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

export function renderInput(props: FieldBaseProps & {
  type?: string;
  value?: string | number;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number | string;
  autocomplete?: string;
}): string {
  const type = props.type || 'text';
  const val = props.value !== undefined ? ` value="${props.value}"` : '';
  const ph = props.placeholder ? ` placeholder="${props.placeholder}"` : '';
  const req = props.required ? ' required' : '';
  const dis = props.disabled ? ' disabled' : '';
  const errCls = props.error ? ' mx-input-error' : '';
  const name = props.name || props.id;
  const numAttrs = [
    props.min !== undefined ? ` min="${props.min}"` : '',
    props.max !== undefined ? ` max="${props.max}"` : '',
    props.step !== undefined ? ` step="${props.step}"` : '',
  ].join('');

  const inputMarkup = `<input type="${type}" id="${props.id}" name="${name}" class="mx-input${errCls}"${val}${ph}${numAttrs}${req}${dis}>`;

  return wrapField(props, inputMarkup);
}

export function renderPasswordInput(props: FieldBaseProps & {
  placeholder?: string;
}): string {
  const req = props.required ? ' required' : '';
  const dis = props.disabled ? ' disabled' : '';
  const errCls = props.error ? ' mx-input-error' : '';
  const name = props.name || props.id;
  const ph = props.placeholder || '••••••••';

  const inputMarkup = `
    <div style="position: relative; display: flex; align-items: center;">
      <input type="password" id="${props.id}" name="${name}" class="mx-input${errCls}" placeholder="${ph}" style="padding-right: 2.75rem;"${req}${dis}>
      <button type="button" onclick="togglePasswordVisibility('${props.id}')" aria-label="Toggle password visibility" style="position: absolute; right: 0.75rem; background: none; border: none; cursor: pointer; color: var(--mx-text-muted); display: flex; align-items: center;">
        ${renderIcon('eye', { size: 18 })}
      </button>
    </div>
  `;

  return wrapField(props, inputMarkup);
}

export function renderCurrencyInput(props: FieldBaseProps & {
  value?: number;
  currency?: string;
  placeholder?: string;
}): string {
  const currency = props.currency || 'NGN';
  const val = props.value !== undefined ? ` value="${props.value}"` : '';
  const ph = props.placeholder || '0.00';
  const req = props.required ? ' required' : '';
  const dis = props.disabled ? ' disabled' : '';
  const errCls = props.error ? ' mx-input-error' : '';
  const name = props.name || props.id;

  const inputMarkup = `
    <div class="mx-input-affix-wrapper">
      <span class="mx-input-prefix">${currency}</span>
      <input type="number" step="0.01" min="0" id="${props.id}" name="${name}" class="mx-input${errCls}"${val} placeholder="${ph}"${req}${dis}>
    </div>
  `;

  return wrapField(props, inputMarkup);
}

export function renderSelect(props: FieldBaseProps & {
  options: Array<{ value: string; label: string; selected?: boolean }>;
}): string {
  const req = props.required ? ' required' : '';
  const dis = props.disabled ? ' disabled' : '';
  const errCls = props.error ? ' mx-input-error' : '';
  const name = props.name || props.id;

  const optionsMarkup = props.options
    .map(o => `<option value="${o.value}"${o.selected ? ' selected' : ''}>${o.label}</option>`)
    .join('');

  const selectMarkup = `
    <select id="${props.id}" name="${name}" class="mx-select${errCls}"${req}${dis}>
      ${optionsMarkup}
    </select>
  `;

  return wrapField(props, selectMarkup);
}

export function renderTextarea(props: FieldBaseProps & {
  rows?: number;
  placeholder?: string;
  value?: string;
}): string {
  const rows = props.rows || 3;
  const ph = props.placeholder ? ` placeholder="${props.placeholder}"` : '';
  const req = props.required ? ' required' : '';
  const dis = props.disabled ? ' disabled' : '';
  const errCls = props.error ? ' mx-input-error' : '';
  const val = props.value || '';
  const name = props.name || props.id;

  const markup = `<textarea id="${props.id}" name="${name}" rows="${rows}" class="mx-textarea${errCls}"${ph}${req}${dis}>${val}</textarea>`;

  return wrapField(props, markup);
}

export function renderOtpInputs(prefix = 'otp'): string {
  return `
    <div class="mx-otp-grid">
      ${[0, 1, 2, 3, 4, 5].map(i => `
        <input type="text" maxlength="1" inputmode="numeric" pattern="[0-9]*" class="mx-otp-box" id="${prefix}_${i}" oninput="handleOtpInput(this, '${prefix}', ${i})" onkeydown="handleOtpBackspace(event, this, '${prefix}', ${i})" aria-label="Digit ${i + 1}" required>
      `).join('')}
    </div>
  `;
}

export function renderCheckbox(props: {
  id: string;
  name?: string;
  label: string;
  checked?: boolean;
  disabled?: boolean;
}): string {
  const chk = props.checked ? ' checked' : '';
  const dis = props.disabled ? ' disabled' : '';
  const name = props.name || props.id;

  return `
    <label class="mx-checkbox-label" for="${props.id}">
      <input type="checkbox" id="${props.id}" name="${name}" class="mx-checkbox"${chk}${dis}>
      <span>${props.label}</span>
    </label>
  `;
}

function wrapField(props: FieldBaseProps, controlMarkup: string): string {
  const labelMarkup = props.label ? `
    <label class="mx-label" for="${props.id}">
      <span>${props.label}${props.required ? '<span class="mx-required-mark">*</span>' : ''}</span>
    </label>
  ` : '';

  const helpMarkup = props.helpText ? `<div class="mx-help-text">${props.helpText}</div>` : '';
  const errMarkup = props.error ? `
    <div class="mx-error-text" role="alert">
      ${renderIcon('alert-circle', { size: 14 })} ${props.error}
    </div>
  ` : '';

  return `
    <div class="mx-form-group">
      ${labelMarkup}
      ${controlMarkup}
      ${helpMarkup}
      ${errMarkup}
    </div>
  `;
}
