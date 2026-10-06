/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Feedback, Modals, Drawers & Confirmation Dialogs
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderIcon, type IconName } from '../icons.ts';
import { renderButton } from './buttons.ts';

export type AlertTone = 'success' | 'warning' | 'danger' | 'info';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  message: string;
  dismissible?: boolean;
}

export function renderAlert(props: AlertProps): string {
  const tone = props.tone || 'info';
  const iconMap: Record<AlertTone, IconName> = {
    success: 'check-circle',
    warning: 'alert-triangle',
    danger: 'alert-circle',
    info: 'alert-circle',
  };

  return `
    <div class="mx-alert mx-alert-${tone}" role="alert">
      <span style="flex-shrink: 0; margin-top: 2px;">
        ${renderIcon(iconMap[tone], { size: 18 })}
      </span>
      <div style="flex: 1;">
        ${props.title ? `<div style="font-weight: 700; margin-bottom: 0.2rem;">${props.title}</div>` : ''}
        <div>${props.message}</div>
      </div>
      ${props.dismissible ? `
        <button type="button" onclick="this.closest('.mx-alert').remove()" aria-label="Dismiss alert" style="background: none; border: none; cursor: pointer; color: currentColor; opacity: 0.7;">
          ${renderIcon('x', { size: 16 })}
        </button>
      ` : ''}
    </div>
  `;
}

export interface ModalProps {
  id: string;
  title: string;
  content: string;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'destructive' | 'accent';
  onConfirmScript?: string;
  cancelLabel?: string;
}

export function renderModal(props: ModalProps): string {
  const confirmVariant = props.confirmVariant || 'primary';
  const confirmLabel = props.confirmLabel || 'Confirm';
  const cancelLabel = props.cancelLabel || 'Cancel';

  return `
    <div id="${props.id}" class="mx-modal-backdrop" onclick="if(event.target===this) closeModal('${props.id}')" role="dialog" aria-modal="true" aria-labelledby="${props.id}_title">
      <div class="mx-modal">
        <div class="mx-modal-header">
          <h3 id="${props.id}_title" class="mx-modal-title">${props.title}</h3>
          <button type="button" onclick="closeModal('${props.id}')" aria-label="Close dialog" class="mx-btn mx-btn-ghost mx-btn-sm mx-btn-icon-only">
            ${renderIcon('x', { size: 18 })}
          </button>
        </div>
        <div class="mx-modal-body">
          ${props.content}
        </div>
        <div class="mx-modal-footer">
          ${renderButton({
            label: cancelLabel,
            variant: 'secondary',
            onClick: `closeModal('${props.id}')`
          })}
          ${renderButton({
            label: confirmLabel,
            variant: confirmVariant,
            onClick: props.onConfirmScript
          })}
        </div>
      </div>
    </div>
  `;
}

export function renderDestructiveConfirmationModal(params: {
  id: string;
  title: string;
  warningMessage: string;
  actionName: string;
  onConfirmScript: string;
}): string {
  const content = `
    <div style="display: flex; gap: 1rem; align-items: flex-start;">
      <div style="color: var(--mx-danger-solid); flex-shrink: 0; background: var(--mx-danger-bg); padding: 0.75rem; border-radius: 50%;">
        ${renderIcon('alert-triangle', { size: 28 })}
      </div>
      <div>
        <div style="font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Attention: Destructive Action</div>
        <p style="font-size: 0.9rem; color: var(--mx-text-muted);">${params.warningMessage}</p>
        <div style="margin-top: 0.75rem; font-size: 0.85rem; padding: 0.5rem 0.75rem; background: var(--mx-surface-muted); border-radius: 4px; border-left: 3px solid var(--mx-danger-solid);">
          This operation will be cryptographically logged to the audit journal and cannot be undone.
        </div>
      </div>
    </div>
  `;

  return renderModal({
    id: params.id,
    title: params.title,
    content,
    confirmLabel: params.actionName,
    confirmVariant: 'destructive',
    onConfirmScript: params.onConfirmScript
  });
}
