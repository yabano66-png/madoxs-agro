import { describe, it } from 'node:test';
import assert from 'node:assert';
import { renderAppShell } from '../src/ui/components/shell.ts';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { NotificationCommunicationService } from '../src/services/notification-communication-service.ts';

describe('Notification Dropdown Popover & Admin Broadcast Feed', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const notifService = new NotificationCommunicationService(repo);

  it('renders notification button with clean default state and popover container matching design', () => {
    const html = renderAppShell({
      title: 'Vendor Dashboard',
      content: '<div>Content</div>',
      user: {
        firstName: 'Ibrahim',
        lastName: 'Bello',
        role: 'VENDOR_SUPPLIER',
        accountType: 'VENDOR'
      }
    });

    // Check notification button and badge
    assert.ok(html.includes('id="topbar-notif-btn"'), 'Must contain topbar notification button');
    assert.ok(html.includes('id="topbarNotifBadge"'), 'Must contain topbar notification badge');
    assert.ok(html.includes('>0</span>'), 'Default badge must display count 0 until admin sends message');

    // Check popover structure
    assert.ok(html.includes('id="madoxNotificationPopover"'), 'Must contain madoxNotificationPopover dropdown');
    assert.ok(html.includes('class="mx-notif-popover-title"'), 'Must contain Notifications title');
    assert.ok(html.includes('Notifications'), 'Must display "Notifications" heading');
    assert.ok(html.includes('id="markAllReadBtn"'), 'Must contain Mark all read button');
    assert.ok(html.includes('Mark all read'), 'Button must say "Mark all read"');

    // Check clean default empty state (no fake messages)
    assert.ok(html.includes('id="madoxNotificationList"'), 'Must contain madoxNotificationList');
    assert.ok(html.includes('No notifications yet'), 'Must render clean default empty state');
    assert.ok(html.includes("You're all caught up!"), 'Must reassure user with caught up message');
  });

  it('delivers real admin notification to user and supports mark as read and unread count tracking', async () => {
    const reg = await authService.register({
      firstName: 'Amina',
      lastName: 'Danjuma',
      email: 'amina.danjuma.notif@example.com',
      phoneNumber: '+2348039998881',
      password: 'Password123!',
      accountType: 'PERSONAL'
    });

    // Initially 0 notifications (clean default)
    const initialUnread = notifService.getUnreadCount(reg.party.partyId);
    assert.strictEqual(initialUnread, 0, 'Initial unread count must be 0');

    // Admin sends real broadcast or system notification
    const dispatchRes = notifService.dispatchNotification({
      recipientPartyId: reg.party.partyId,
      recipientUserId: reg.user.userId,
      eventType: 'SYSTEM_ANNOUNCEMENT',
      title: 'Platform Maintenance Notice',
      message: 'Scheduled maintenance will occur tonight at 02:00 UTC.',
      priority: 'HIGH'
    });
    const notif = dispatchRes.notification!;
    assert.ok(notif && notif.notificationId, 'Must create valid notification');

    const notifications = notifService.listUserNotifications(reg.party.partyId);
    assert.strictEqual(notifications.length, 1, 'Should have exactly 1 real notification');
    assert.strictEqual(notifications[0].isRead, false, 'Notification should initially be unread');

    const unreadCountBefore = notifService.getUnreadCount(reg.party.partyId);
    assert.strictEqual(unreadCountBefore, 1, 'Unread count should be 1');

    const session = authService.createSessionForUser(reg.user.userId, ['BUYER']);
    const ctx = authService.getAuthContext(session.token)!;

    // Mark as read
    const markRes = notifService.markAsRead(notif.notificationId, ctx);
    assert.strictEqual(markRes.isRead, true, 'Should mark notification as read');

    const unreadCountAfter = notifService.getUnreadCount(reg.party.partyId);
    assert.strictEqual(unreadCountAfter, 0, 'Unread count should become 0');
  });
});
