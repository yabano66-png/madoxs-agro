/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 35 — Notifications, Messaging & Communication Management UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * 1. User In-App Notification Center & Communication Preferences (/notifications)
 * 2. Admin Communication Management, Delivery Audit & Broadcast Console (/admin/communications)
 */

import type {
  NotificationRecord,
  RoleCode
} from '../../types/entities.ts';
import type {
  NotificationCategory,
  NotificationDeliveryLog,
  CommunicationTemplate,
  UserCommunicationPreferences,
  PlatformAnnouncement,
  CommunicationDeliveryStats
} from '../../types/notification-communication.ts';
import { renderAppShell } from '../components/shell.ts';
import { renderCard, renderKpiCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderButton } from '../components/buttons.ts';
import { renderEmptyState } from '../components/states.ts';
import { renderIcon } from '../icons.ts';

export interface NotificationCenterViewModel {
  user: {
    partyId: string;
    fullName: string;
    email: string;
    roles: RoleCode[];
    activeRole: RoleCode;
  };
  notifications: NotificationRecord[];
  unreadCount: number;
  announcements: PlatformAnnouncement[];
  preferences: UserCommunicationPreferences;
  activeTab?: 'all' | 'unread' | 'announcements' | 'preferences';
  activeCategory?: NotificationCategory | 'ALL';
}

export interface AdminCommunicationsViewModel {
  user: {
    partyId: string;
    fullName: string;
    email: string;
    roles: RoleCode[];
    activeRole: RoleCode;
  };
  stats: CommunicationDeliveryStats;
  deliveryLogs: NotificationDeliveryLog[];
  templates: CommunicationTemplate[];
  announcements: PlatformAnnouncement[];
  activeTab?: 'deliveries' | 'templates' | 'announcements';
}

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  ACCOUNT_SECURITY: 'Account & Security',
  AGRICULTURE_PRODUCTION: 'Agriculture & Production',
  MARKETPLACE_PROCUREMENT: 'Marketplace & Procurement',
  WAREHOUSE_INVENTORY: 'Warehouse & Inventory',
  QUALITY_LOGISTICS_DELIVERY: 'Quality, Logistics & POD',
  PAYMENTS_FINANCE: 'Payments, Settlement & Finance',
  DOCUMENTS_COMPLIANCE_APPROVALS: 'Documents, Compliance & Approvals',
  CUSTOMER_CARE_INTELLIGENCE: 'Customer Care & Intelligence',
  PLATFORM_ANNOUNCEMENT: 'Platform Announcements'
};

function renderPriorityTone(priority?: string): 'danger' | 'warning' | 'primary' | 'neutral' {
  switch (priority) {
    case 'CRITICAL':
      return 'danger';
    case 'HIGH':
      return 'warning';
    case 'LOW':
      return 'neutral';
    default:
      return 'primary';
  }
}

function renderDeliveryStatusTone(status?: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'DELIVERED':
      return 'success';
    case 'SENT':
      return 'info';
    case 'RETRY_SCHEDULED':
    case 'QUEUED':
      return 'warning';
    case 'FAILED':
      return 'danger';
    default:
      return 'neutral';
  }
}

/**
 * Renders the unified In-App Notification Center & Communication Preferences workspace (/notifications)
 */
export function renderNotificationCenterView(vm: NotificationCenterViewModel): string {
  const activeTab = vm.activeTab || 'all';
  const activeCategory = vm.activeCategory || 'ALL';

  const filteredNotifications = vm.notifications.filter(n => {
    if (activeTab === 'unread' && n.isRead) return false;
    if (activeCategory !== 'ALL' && n.category !== activeCategory) return false;
    return true;
  });

  const headerActions = `
    <div style="display: flex; gap: 0.75rem; align-items: center;">
      ${vm.unreadCount > 0 ? renderButton({
        label: `Mark All Read (${vm.unreadCount})`,
        variant: 'secondary',
        icon: 'check-circle',
        onClick: 'markAllNotificationsRead()'
      }) : ''}
      <a href="/notifications?tab=preferences" class="mx-btn mx-btn-outline" style="text-decoration: none;">
        ${renderIcon('settings', { size: 16 })}
        <span>Channel Preferences</span>
      </a>
    </div>
  `;

  // Category filter bar
  const categories: Array<{ code: NotificationCategory | 'ALL'; label: string }> = [
    { code: 'ALL', label: 'All Categories' },
    { code: 'ACCOUNT_SECURITY', label: 'Security' },
    { code: 'PAYMENTS_FINANCE', label: 'Payments & Finance' },
    { code: 'MARKETPLACE_PROCUREMENT', label: 'Procurement & Orders' },
    { code: 'QUALITY_LOGISTICS_DELIVERY', label: 'Quality & Logistics' },
    { code: 'WAREHOUSE_INVENTORY', label: 'Warehouse & Lots' },
    { code: 'DOCUMENTS_COMPLIANCE_APPROVALS', label: 'Compliance & Approvals' },
    { code: 'CUSTOMER_CARE_INTELLIGENCE', label: 'Support & Intelligence' },
    { code: 'AGRICULTURE_PRODUCTION', label: 'Production' },
    { code: 'PLATFORM_ANNOUNCEMENT', label: 'Announcements' }
  ];

  const categoryFilterBar = `
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1.25rem;">
      ${categories.map(cat => {
        const isCurrent = activeCategory === cat.code;
        return `
          <a href="/notifications?tab=${activeTab}&category=${cat.code}"
             style="padding: 0.35rem 0.75rem; border-radius: 999px; font-size: 0.78rem; font-weight: 600; text-decoration: none; border: 1px solid ${isCurrent ? 'var(--mx-brand-primary)' : 'var(--mx-border)'}; background: ${isCurrent ? 'var(--mx-brand-primary)' : 'var(--mx-surface)'}; color: ${isCurrent ? '#FFFFFF' : 'var(--mx-text-body)'};">
            ${cat.label}
          </a>
        `;
      }).join('')}
    </div>
  `;

  // Notifications list markup
  const notificationsListMarkup = filteredNotifications.length === 0
    ? renderEmptyState({
        title: activeTab === 'unread' ? 'All caught up! No unread notifications' : 'No notifications found',
        description: 'Operational alerts across weighbridge tickets, quality grading, escrow settlements, and compliance workflows will appear here.',
        icon: 'bell'
      })
    : `
      <div style="display: flex; flex-direction: column; gap: 0.75rem;">
        ${filteredNotifications.map(n => {
          const isUnread = !n.isRead;
          const catLabel = n.category ? (CATEGORY_LABELS[n.category as NotificationCategory] || n.category) : 'Operational Alert';
          return `
            <div class="mx-notification-item ${isUnread ? 'unread' : 'read'}"
                 data-notification-id="${n.id}"
                 style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; padding: 1.1rem 1.25rem; border-radius: var(--mx-radius-md); border: 1px solid ${isUnread ? 'var(--mx-brand-accent)' : 'var(--mx-border)'}; background: ${isUnread ? '#F4FBF7' : 'var(--mx-surface)'}; transition: all 0.15s ease;">
              <div style="display: flex; gap: 0.9rem; align-items: flex-start; flex: 1;">
                <div style="margin-top: 0.25rem; width: 10px; height: 10px; border-radius: 50%; background: ${isUnread ? 'var(--mx-brand-accent)' : 'transparent'}; border: ${isUnread ? 'none' : '1px solid var(--mx-border)'}; flex-shrink: 0;"
                     title="${isUnread ? 'Unread Notification' : 'Read Notification'}"></div>
                <div style="flex: 1;">
                  <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
                    <strong style="font-size: 0.95rem; color: var(--mx-text-heading);">${n.title}</strong>
                    ${renderBadge({ label: catLabel, tone: 'neutral' })}
                    ${n.priority ? renderBadge({ label: n.priority, tone: renderPriorityTone(n.priority) }) : ''}
                    ${n.channel ? renderBadge({ label: n.channel, tone: 'info' }) : ''}
                    ${isUnread ? renderBadge({ label: 'UNREAD', tone: 'success' }) : renderBadge({ label: 'READ', tone: 'neutral' })}
                  </div>
                  <p style="margin: 0 0 0.5rem 0; font-size: 0.875rem; color: var(--mx-text-body); line-height: 1.45;">
                    ${n.message}
                  </p>
                  <div style="display: flex; align-items: center; gap: 1rem; font-size: 0.75rem; color: var(--mx-text-muted);">
                    <span>Created: ${new Date(n.createdAt).toLocaleString()}</span>
                    ${n.entityTable && n.entityId ? `<span>Ref: <code>${n.entityTable}:${n.entityId}</code></span>` : ''}
                    ${n.readAt ? `<span>Read: ${new Date(n.readAt).toLocaleString()}</span>` : ''}
                  </div>
                </div>
              </div>
              <div style="display: flex; gap: 0.5rem; align-items: center; flex-shrink: 0;">
                ${n.destinationRoute ? `
                  <a href="${n.destinationRoute}" class="mx-btn mx-btn-outline mx-btn-sm" style="text-decoration: none; font-size: 0.78rem;">
                    <span>View Record</span>
                    ${renderIcon('arrow-up-right', { size: 14 })}
                  </a>
                ` : ''}
                ${isUnread ? renderButton({
                  label: 'Mark Read',
                  variant: 'ghost',
                  size: 'sm',
                  onClick: `markNotificationRead('${n.id}')`
                }) : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

  // Announcements tab markup
  const announcementsMarkup = vm.announcements.length === 0
    ? renderEmptyState({
        title: 'No active platform announcements',
        description: 'Official Madox commodity window notices, compliance deadlines, and system advisories will appear here.',
        icon: 'bell'
      })
    : `
      <div style="display: flex; flex-direction: column; gap: 1rem;">
        ${vm.announcements.map(ann => `
          <div style="padding: 1.25rem; border-radius: var(--mx-radius-md); border-left: 4px solid var(--mx-brand-primary); border-top: 1px solid var(--mx-border); border-right: 1px solid var(--mx-border); border-bottom: 1px solid var(--mx-border); background: var(--mx-surface);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <strong style="font-size: 1rem; color: var(--mx-text-heading);">${ann.title}</strong>
                ${renderBadge({ label: ann.priority, tone: renderPriorityTone(ann.priority) })}
              </div>
              <span style="font-size: 0.78rem; color: var(--mx-text-muted);">${new Date(ann.publishedAt).toLocaleString()}</span>
            </div>
            <p style="margin: 0 0 0.75rem 0; font-size: 0.9rem; color: var(--mx-text-body); line-height: 1.5;">
              ${ann.message}
            </p>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: var(--mx-text-muted);">
              <span>Audience: ${ann.targetRoles && ann.targetRoles.length > 0 ? ann.targetRoles.join(', ') : 'All Platform Participants'}</span>
              ${ann.destinationRoute ? `<a href="${ann.destinationRoute}" style="color: var(--mx-brand-primary); font-weight: 600;">Open Linked Workspace &rarr;</a>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;

  // Preferences tab markup
  const prefs = vm.preferences;
  const disabledCats = new Set(prefs.disabledCategories || []);

  const preferencesMarkup = renderCard({
    title: 'Multi-Channel Communication & Alert Preferences',
    subtitle: 'Configure how MATIP delivers operational alerts, settlement confirmations, and advisories.',
    icon: 'settings',
    content: `
      <form id="communicationPreferencesForm" onsubmit="saveCommunicationPreferences(event)" style="display: flex; flex-direction: column; gap: 1.5rem;">
        <div style="padding: 1rem; border-radius: var(--mx-radius-sm); background: #EFF8FF; border: 1px solid #B2DDFF; color: #175CD3; font-size: 0.84rem;">
          <strong>Mandatory Security & Transactional Guarantee:</strong> Critical security alerts (<code>ACCOUNT_SECURITY</code>), OTP verifications, and mandatory escrow settlement/dispute notices cannot be disabled and will always be delivered to protect your account.
        </div>

        <div>
          <h4 style="margin: 0 0 0.75rem 0; font-size: 0.95rem; color: var(--mx-text-heading);">1. Delivery Channels</h4>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
            <label style="display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.85rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); cursor: pointer;">
              <input type="checkbox" id="pref_inAppAlerts" ${prefs.inAppAlerts ? 'checked' : ''} style="margin-top: 0.2rem;">
              <div>
                <strong style="display: block; font-size: 0.875rem;">In-App Notification Center</strong>
                <span style="font-size: 0.78rem; color: var(--mx-text-muted);">Real-time workspace bell alerts & action links</span>
              </div>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.85rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); cursor: pointer;">
              <input type="checkbox" id="pref_emailAlerts" ${prefs.emailAlerts ? 'checked' : ''} style="margin-top: 0.2rem;">
              <div>
                <strong style="display: block; font-size: 0.875rem;">Email Dispatches</strong>
                <span style="font-size: 0.78rem; color: var(--mx-text-muted);">Settlement advisories, approvals & compliance dossiers</span>
              </div>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.85rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); cursor: pointer;">
              <input type="checkbox" id="pref_smsAlerts" ${prefs.smsAlerts ? 'checked' : ''} style="margin-top: 0.2rem;">
              <div>
                <strong style="display: block; font-size: 0.875rem;">SMS / Text Alerts</strong>
                <span style="font-size: 0.78rem; color: var(--mx-text-muted);">Weighbridge receipts, dispatch OTPs & payment alerts</span>
              </div>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.85rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); cursor: pointer;">
              <input type="checkbox" id="pref_pushAlerts" ${prefs.pushAlerts ? 'checked' : ''} style="margin-top: 0.2rem;">
              <div>
                <strong style="display: block; font-size: 0.875rem;">Mobile & Browser Push</strong>
                <span style="font-size: 0.78rem; color: var(--mx-text-muted);">Instant field officer & logistics status pings</span>
              </div>
            </label>
          </div>
        </div>

        <div>
          <h4 style="margin: 0 0 0.75rem 0; font-size: 0.95rem; color: var(--mx-text-heading);">2. Category Subscriptions</h4>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 0.75rem;">
            <label style="display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 0.85rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); opacity: 0.85;">
              <input type="checkbox" checked disabled>
              <span style="font-size: 0.85rem; font-weight: 600;">Account & Security (Mandatory)</span>
            </label>
            ${(['PAYMENTS_FINANCE', 'MARKETPLACE_PROCUREMENT', 'WAREHOUSE_INVENTORY', 'QUALITY_LOGISTICS_DELIVERY', 'DOCUMENTS_COMPLIANCE_APPROVALS', 'CUSTOMER_CARE_INTELLIGENCE', 'AGRICULTURE_PRODUCTION', 'PLATFORM_ANNOUNCEMENT'] as NotificationCategory[]).map(cat => `
              <label style="display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 0.85rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); cursor: pointer;">
                <input type="checkbox" class="pref-cat-toggle" data-category="${cat}" ${!disabledCats.has(cat) ? 'checked' : ''}>
                <span style="font-size: 0.85rem; font-weight: 500;">${CATEGORY_LABELS[cat]}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div>
            <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.35rem;">Summary Digest Frequency</label>
            <select id="pref_digestFrequency" class="mx-input" style="width: 100%;">
              <option value="IMMEDIATE" ${prefs.digestFrequency === 'IMMEDIATE' ? 'selected' : ''}>Immediate Real-Time Dispatch</option>
              <option value="DAILY_DIGEST" ${prefs.digestFrequency === 'DAILY_DIGEST' ? 'selected' : ''}>Daily Executive Summary</option>
              <option value="WEEKLY_DIGEST" ${prefs.digestFrequency === 'WEEKLY_DIGEST' ? 'selected' : ''}>Weekly Digest</option>
            </select>
          </div>
          <div style="display: flex; align-items: flex-end;">
            <label style="display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 0;">
              <input type="checkbox" id="pref_marketingAndAnnouncements" ${prefs.marketingAndAnnouncements ? 'checked' : ''}>
              <span style="font-size: 0.85rem;">Receive seasonal commodity window & grant opportunity broadcasts</span>
            </label>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border);">
          <button type="submit" class="mx-btn mx-btn-primary">Save Communication Preferences</button>
        </div>
      </form>
    `
  });

  const mainContent = `
    <!-- KPI Summary Row -->
    <div class="mx-grid-4" style="margin-bottom: 1.5rem;">
      ${renderKpiCard({
        label: 'Unread Notifications',
        value: String(vm.unreadCount),
        subtitle: 'Actionable alerts requiring attention',
        icon: 'bell'
      })}
      ${renderKpiCard({
        label: 'Total Notifications',
        value: String(vm.notifications.length),
        subtitle: 'In-app operational audit history',
        icon: 'file-text'
      })}
      ${renderKpiCard({
        label: 'Active Announcements',
        value: String(vm.announcements.length),
        subtitle: 'Scoped platform broadcasts',
        icon: 'building'
      })}
      ${renderKpiCard({
        label: 'Active Channels',
        value: [
          prefs.inAppAlerts ? 'In-App' : null,
          prefs.emailAlerts ? 'Email' : null,
          prefs.smsAlerts ? 'SMS' : null,
          prefs.pushAlerts ? 'Push' : null
        ].filter(Boolean).join(', ') || 'Mandatory Only',
        subtitle: `Digest: ${prefs.digestFrequency}`,
        icon: 'shield-check'
      })}
    </div>

    <!-- Navigation Tabs -->
    <div style="display: flex; gap: 0.5rem; border-bottom: 1px solid var(--mx-border); margin-bottom: 1.25rem;">
      <a href="/notifications?tab=all"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'all' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'all' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        All Notifications (${vm.notifications.length})
      </a>
      <a href="/notifications?tab=unread"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'unread' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'unread' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Unread (${vm.unreadCount})
      </a>
      <a href="/notifications?tab=announcements"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'announcements' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'announcements' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Platform Broadcasts (${vm.announcements.length})
      </a>
      <a href="/notifications?tab=preferences"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'preferences' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'preferences' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Channel Preferences
      </a>
    </div>

    ${(activeTab === 'all' || activeTab === 'unread') ? categoryFilterBar + notificationsListMarkup : ''}
    ${activeTab === 'announcements' ? announcementsMarkup : ''}
    ${activeTab === 'preferences' ? preferencesMarkup : ''}

    <script>
      async function markNotificationRead(notificationId) {
        try {
          const res = await fetch('/api/v1/notifications/' + encodeURIComponent(notificationId) + '/read', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            }
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            alert('Unable to mark notification as read: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }

      async function markAllNotificationsRead() {
        try {
          const res = await fetch('/api/v1/notifications/read-all', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            }
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            alert('Error: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }

      async function saveCommunicationPreferences(e) {
        e.preventDefault();
        const disabledCategories = [];
        document.querySelectorAll('.pref-cat-toggle').forEach(cb => {
          if (!cb.checked) {
            disabledCategories.push(cb.getAttribute('data-category'));
          }
        });

        const payload = {
          inAppAlerts: document.getElementById('pref_inAppAlerts').checked,
          emailAlerts: document.getElementById('pref_emailAlerts').checked,
          smsAlerts: document.getElementById('pref_smsAlerts').checked,
          pushAlerts: document.getElementById('pref_pushAlerts').checked,
          marketingAndAnnouncements: document.getElementById('pref_marketingAndAnnouncements').checked,
          digestFrequency: document.getElementById('pref_digestFrequency').value,
          disabledCategories
        };

        try {
          const res = await fetch('/api/v1/notifications/preferences', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            alert('Communication preferences updated.');
            window.location.reload();
          } else {
            alert('Failed to update preferences: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Notification Center & Communications',
    description: 'Real-time operational notifications, verified settlement alerts, compliance reminders, and channel preferences.',
    activeNavId: 'notifications',
    breadcrumbs: [
      { label: 'Platform' },
      { label: 'Notification Center' }
    ],
    actions: headerActions,
    user: vm.user,
    content: mainContent
  });
}

/**
 * Renders the Admin Communication Management, Delivery Audit & Broadcast Console (/admin/communications)
 */
export function renderAdminCommunicationsView(vm: AdminCommunicationsViewModel): string {
  const activeTab = vm.activeTab || 'deliveries';
  const stats = vm.stats;

  const deliveriesMarkup = renderCard({
    title: 'Multi-Channel Delivery Log & Bounded Retry Queue',
    subtitle: 'External Email/SMS dispatches remain SENT until verified delivery receipt confirmation; failed dispatches retry up to 3 bounded attempts.',
    icon: 'mail',
    content: vm.deliveryLogs.length === 0
      ? renderEmptyState({
          title: 'No delivery logs recorded yet',
          description: 'Channel delivery attempts across In-App, Email, SMS, and Push will be audited here.',
          icon: 'mail'
        })
      : `
        <div class="mx-table-container">
          <table class="mx-table">
            <thead>
              <tr>
                <th>Delivery ID</th>
                <th>Recipient</th>
                <th>Event / Category</th>
                <th>Channel</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Provider Ref / Error</th>
                <th>Timestamp</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${vm.deliveryLogs.map(log => {
                const id = log.deliveryId || (log as any).id;
                const dest = log.destinationMasked || (log as any).recipientAddress || 'In-App Direct';
                const event = log.templateCode || (log as any).eventType || 'PLATFORM_ALERT';
                const err = log.errorMessage || (log as any).lastError;
                return `
                <tr>
                  <td><code>${id}</code></td>
                  <td>
                    <div style="font-weight: 600;">${log.recipientPartyId}</div>
                    <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${dest}</div>
                  </td>
                  <td>
                    <div style="font-weight: 600; font-size: 0.8125rem;">${event}</div>
                    <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${(log as any).category || 'TRANSACTIONAL'}</div>
                  </td>
                  <td>${renderBadge({ label: log.channel, tone: 'info' })}</td>
                  <td>${renderBadge({ label: log.status, tone: renderDeliveryStatusTone(log.status) })}</td>
                  <td><span style="font-family: var(--mx-font-mono);">${log.attemptCount} / ${log.maxRetries}</span></td>
                  <td style="font-size: 0.78rem;">
                    ${log.providerMessageId ? `<code>${log.providerMessageId}</code>` : ''}
                    ${err ? `<div style="color: var(--mx-danger-text); font-weight: 600;">${err}</div>` : ''}
                  </td>
                  <td style="font-size: 0.78rem; color: var(--mx-text-muted);">
                    ${new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td>
                    <div style="display: flex; gap: 0.35rem;">
                      ${(log.status === 'FAILED' || (log.status as any) === 'RETRY_SCHEDULED') && log.attemptCount < log.maxRetries ? renderButton({
                        label: 'Retry',
                        variant: 'outline',
                        size: 'sm',
                        onClick: `retryDelivery('${id}')`
                      }) : ''}
                      ${log.status === 'SENT' ? renderButton({
                        label: 'Confirm Receipt',
                        variant: 'ghost',
                        size: 'sm',
                        onClick: `confirmDeliveryReceipt('${id}')`
                      }) : ''}
                    </div>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `
  });

  const templatesMarkup = renderCard({
    title: 'Standardized Branded Communication Templates',
    subtitle: 'Centralized templates with variable validation and automatic secret redaction.',
    icon: 'file-text',
    content: `
      <div class="mx-table-container">
        <table class="mx-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name & Category</th>
              <th>Channels</th>
              <th>Mandatory</th>
              <th>Required Variables</th>
              <th>Subject / Preview</th>
            </tr>
          </thead>
          <tbody>
            ${vm.templates.map(tpl => `
              <tr>
                <td><code>${tpl.code}</code></td>
                <td>
                  <div style="font-weight: 700;">${tpl.name}</div>
                  <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${tpl.category}</div>
                </td>
                <td>
                  <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                    ${tpl.supportedChannels.map(ch => renderBadge({ label: ch, tone: 'info' })).join('')}
                  </div>
                </td>
                <td>
                  ${tpl.isMandatorySecurityOrTransactional
                    ? renderBadge({ label: 'MANDATORY', tone: 'warning' })
                    : renderBadge({ label: 'OPTIONAL', tone: 'neutral' })}
                </td>
                <td>
                  <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                    ${tpl.requiredVariables.map(v => `<code>{{${v}}}</code>`).join(' ')}
                  </div>
                </td>
                <td style="max-width: 320px; font-size: 0.8rem;">
                  <div style="font-weight: 600; color: var(--mx-text-heading);">${tpl.subjectTemplate}</div>
                  <div style="color: var(--mx-text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${tpl.inAppBodyTemplate}</div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `
  });

  const announcementsAdminMarkup = `
    <div class="mx-grid-1-2">
      <div>
        ${renderCard({
          title: 'Publish Scoped Platform Announcement',
          subtitle: 'Broadcast targeted operational advisories to specific roles, organizations, or projects.',
          icon: 'bell',
          content: `
            <form id="publishAnnouncementForm" onsubmit="publishAnnouncement(event)" style="display: flex; flex-direction: column; gap: 1rem;">
              <div>
                <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.3rem;">Announcement Title</label>
                <input type="text" id="ann_title" class="mx-input" required placeholder="e.g., Dry Season Grain Quality Moisture Threshold Update" style="width: 100%;">
              </div>
              <div>
                <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.3rem;">Message Body</label>
                <textarea id="ann_message" class="mx-input" rows="4" required placeholder="Enter official advisory details..." style="width: 100%;"></textarea>
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
                <div>
                  <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.3rem;">Priority</label>
                  <select id="ann_priority" class="mx-input" style="width: 100%;">
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.3rem;">Target Role Filter (Optional)</label>
                  <select id="ann_targetRole" class="mx-input" style="width: 100%;">
                    <option value="">All Platform Roles</option>
                    <option value="FARMER">FARMER</option>
                    <option value="VENDOR">VENDOR</option>
                    <option value="BUYER">BUYER</option>
                    <option value="WAREHOUSE_MANAGER">WAREHOUSE_MANAGER</option>
                    <option value="LOGISTICS_COORDINATOR">LOGISTICS_COORDINATOR</option>
                    <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
                    <option value="FIELD_OFFICER">FIELD_OFFICER</option>
                  </select>
                </div>
              </div>
              <div>
                <label style="display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 0.3rem;">Authorized Destination Route (Optional)</label>
                <input type="text" id="ann_route" class="mx-input" placeholder="/dashboard" value="/dashboard" style="width: 100%;">
              </div>
              <button type="submit" class="mx-btn mx-btn-primary">Broadcast Announcement</button>
            </form>
          `
        })}
      </div>
      <div>
        ${renderCard({
          title: 'Published Broadcast History',
          subtitle: 'Audit trail of platform-wide and role-scoped announcements.',
          icon: 'file-text',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.85rem;">
              ${vm.announcements.map(ann => `
                <div style="padding: 1rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm);">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                    <strong>${ann.title}</strong>
                    ${renderBadge({ label: ann.priority, tone: renderPriorityTone(ann.priority) })}
                  </div>
                  <p style="margin: 0 0 0.5rem 0; font-size: 0.84rem; color: var(--mx-text-body);">${ann.message}</p>
                  <div style="font-size: 0.75rem; color: var(--mx-text-muted);">
                    Roles: ${ann.targetRoles && ann.targetRoles.length > 0 ? ann.targetRoles.join(', ') : 'ALL'} • Published: ${new Date(ann.publishedAt).toLocaleString()}
                  </div>
                </div>
              `).join('')}
            </div>
          `
        })}
      </div>
    </div>
  `;

  const mainContent = `
    <div class="mx-grid-4" style="margin-bottom: 1.5rem;">
      ${renderKpiCard({
        label: 'Deliveries Attempted',
        value: String(stats.totalDeliveriesAttempted),
        subtitle: `${stats.deliveredCount} Confirmed Delivered • ${stats.sentCount} Sent (Awaiting Receipt)`,
        icon: 'mail'
      })}
      ${renderKpiCard({
        label: 'Failed / Retry Queue',
        value: `${stats.failedCount} / ${stats.retryScheduledCount}`,
        subtitle: 'Bounded 3-attempt retry protection',
        icon: 'alert-triangle'
      })}
      ${renderKpiCard({
        label: 'Preference Suppressed',
        value: String(stats.suppressedByPreferenceCount),
        subtitle: 'Opted-out non-critical dispatches',
        icon: 'shield-check'
      })}
      ${renderKpiCard({
        label: 'Active Templates',
        value: String(vm.templates.length),
        subtitle: 'Standardized Madox templates',
        icon: 'file-text'
      })}
    </div>

    <div style="display: flex; gap: 0.5rem; border-bottom: 1px solid var(--mx-border); margin-bottom: 1.25rem;">
      <a href="/admin/communications?tab=deliveries"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'deliveries' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'deliveries' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Delivery Logs & Retry Queue (${vm.deliveryLogs.length})
      </a>
      <a href="/admin/communications?tab=templates"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'templates' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'templates' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Communication Templates (${vm.templates.length})
      </a>
      <a href="/admin/communications?tab=announcements"
         style="padding: 0.75rem 1.15rem; font-weight: 700; font-size: 0.875rem; text-decoration: none; border-bottom: 2px solid ${activeTab === 'announcements' ? 'var(--mx-brand-primary)' : 'transparent'}; color: ${activeTab === 'announcements' ? 'var(--mx-brand-primary)' : 'var(--mx-text-muted)'};">
        Platform Announcements (${vm.announcements.length})
      </a>
    </div>

    ${activeTab === 'deliveries' ? deliveriesMarkup : ''}
    ${activeTab === 'templates' ? templatesMarkup : ''}
    ${activeTab === 'announcements' ? announcementsAdminMarkup : ''}

    <script>
      async function retryDelivery(deliveryId) {
        try {
          const res = await fetch('/api/v1/communications/deliveries/' + encodeURIComponent(deliveryId) + '/retry', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            }
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            alert('Retry failed: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }

      async function confirmDeliveryReceipt(deliveryId) {
        try {
          const res = await fetch('/api/v1/communications/deliveries/' + encodeURIComponent(deliveryId) + '/receipt', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            }
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            alert('Confirmation failed: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }

      async function publishAnnouncement(e) {
        e.preventDefault();
        const roleVal = document.getElementById('ann_targetRole').value;
        const payload = {
          title: document.getElementById('ann_title').value,
          message: document.getElementById('ann_message').value,
          priority: document.getElementById('ann_priority').value,
          destinationRoute: document.getElementById('ann_route').value || '/dashboard',
          targetRoles: roleVal ? [roleVal] : undefined,
          channels: ['IN_APP', 'EMAIL']
        };

        try {
          const res = await fetch('/api/v1/communications/announcements', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + (localStorage.getItem('matip_token') || '')
            },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            alert('Announcement broadcast published to ' + data.data.dispatchedCount + ' recipient(s).');
            window.location.reload();
          } else {
            alert('Broadcast error: ' + (data.error || 'Unknown error'));
          }
        } catch (err) {
          alert('Network error: ' + err.message);
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Communication & Delivery Governance',
    description: 'Centralized multi-channel dispatch monitoring, bounded retry management, template registry, and scoped broadcasts.',
    activeNavId: 'admin_communications',
    breadcrumbs: [
      { label: 'Administration', url: '/admin' },
      { label: 'Communications & Messaging' }
    ],
    user: vm.user,
    content: mainContent
  });
}
