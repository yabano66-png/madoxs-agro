/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Reusable Button Component System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderIcon, type IconName } from '../icons.ts';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  iconOnly?: boolean;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: string;
  href?: string;
  id?: string;
  className?: string;
  ariaLabel?: string;
}

export function renderButton(props: ButtonProps): string {
  const variant = props.variant || 'primary';
  const size = props.size || 'md';
  const type = props.type || 'button';
  const pos = props.iconPosition || 'left';

  const classes = [
    'mx-btn',
    `mx-btn-${variant}`,
    size !== 'md' ? `mx-btn-${size}` : '',
    props.fullWidth ? 'mx-btn-full' : '',
    props.iconOnly ? 'mx-btn-icon-only' : '',
    props.className || '',
  ].filter(Boolean).join(' ');

  const iconMarkup = props.icon ? renderIcon(props.icon, { size: size === 'sm' ? 16 : 18 }) : '';
  const loadingMarkup = props.loading
    ? `<span class="mx-spinner" style="width: 14px; height: 14px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; display: inline-block; animation: spin 0.6s linear infinite;" aria-hidden="true"></span>`
    : '';

  const content = [
    props.loading ? loadingMarkup : (pos === 'left' ? iconMarkup : ''),
    props.label ? `<span>${props.label}</span>` : '',
    !props.loading && pos === 'right' ? iconMarkup : '',
  ].filter(Boolean).join(' ');

  const idAttr = props.id ? ` id="${props.id}"` : '';
  const clickAttr = props.onClick ? ` onclick="${props.onClick}"` : '';
  const ariaLabelAttr = props.ariaLabel || (props.iconOnly && props.label ? props.label : undefined);
  const ariaAttr = ariaLabelAttr ? ` aria-label="${ariaLabelAttr}"` : '';
  const disabledAttr = props.disabled || props.loading ? ' disabled aria-disabled="true"' : '';

  if (props.href && !props.disabled) {
    return `<a href="${props.href}" class="${classes}"${idAttr}${clickAttr}${ariaAttr}>${content}</a>`;
  }

  return `<button type="${type}" class="${classes}"${idAttr}${clickAttr}${ariaAttr}${disabledAttr}>${content}</button>`;
}
