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

  it('renders notification button with unread count 1 and popover container matching design', () => {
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
    assert.ok(html.includes('>1</span>'), 'Badge must display count 1');

    // Check popover structure
    assert.ok(html.includes('id="madoxNotificationPopover"'), 'Must contain madoxNotificationPopover dropdown');
    assert.ok(html.includes('class="mx-notif-popover-title"'), 'Must contain Notifications title');
    assert.ok(html.includes('Notifications'), 'Must display "Notifications" heading');
    assert.ok(html.includes('id="markAllReadBtn"'), 'Must contain Mark all read button');
    assert.ok(html.includes('Mark all read'), 'Button must say "Mark all read"');

    // Check list container and exact reference card
    assert.ok(html.includes('id="madoxNotificationList"'), 'Must contain madoxNotificationList');
    assert.ok(html.includes('Share on Facebook and Instagram'), 'Must render "Share on Facebook and Instagram" title');
    assert.ok(html.includes('You can share your product listings on Farmzy with your Friends on Facebook'), 'Must render product share message body');
    assert.ok(html.includes('1 day ago'), 'Must render timestamp "1 day ago"');
    assert.ok(html.includes('class="mx-notif-unread-dot"'), 'Must render green unread dot');
  });

  it('provisions admin broadcast notification on registration and allows mark-all-read', async () => {
    const reg = await authService.register({
      firstName: 'Amina',
      lastName: 'Danjuma',
      email: 'amina.danjuma.notif@example.com',
      phoneNumber: '+2348039998881',
      password: 'Password123!',
      accountType: 'PERSONAL'
    });

    const notifications = notifService.listUserNotifications(reg.party.partyId);
    assert.ok(notifications.length >= 1, 'Should have at least 1 notification seeded');
    const broadcast = notifications.find(n => n.title.includes('Share on Facebook'));
    assert.ok(broadcast, 'Should have the admin broadcast notification');
    assert.strictEqual(broadcast.isRead, false, 'Broadcast should initially be unread');

    const unreadCountBefore = notifService.getUnreadCount(reg.party.partyId);
    assert.ok(unreadCountBefore >= 1, 'Unread count should be >= 1');

    // Mark all as read
    const markRes = notifService.markAllAsRead(reg.party.partyId);
    assert.ok(markRes.updatedCount >= 1, 'Should mark at least 1 notification as read');

    const unreadCountAfter = notifService.getUnreadCount(reg.party.partyId);
    assert.strictEqual(unreadCountAfter, 0, 'Unread count should become 0');
  });
});
