import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderButton } from '../components/buttons.ts';
import { renderBadge } from '../components/badges.ts';

export function renderAdminUsersPage(usersData: any, userContext: any): string {
  const usersRows = usersData.users.map((u: any) => `
    <tr>
      <td style="padding: 1rem; border-bottom: 1px solid var(--mx-border);">
        <strong style="display: block; color: var(--mx-text-heading);">${u.name}</strong>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted);">${u.email}</span>
        ${u.staffAssignment ? `
          <div style="margin-top: 0.35rem; display: flex; align-items: center; gap: 0.35rem;">
            <span class="mx-badge ${u.staffAssignment.status === 'ACTIVE' ? 'mx-badge--success' : 'mx-badge--warning'}" style="font-size: 0.72rem; font-weight: 700;">
              Staff: ${u.staffAssignment.role} &bull; ${u.staffAssignment.status}
            </span>
          </div>
        ` : ''}
      </td>
      <td style="padding: 1rem; border-bottom: 1px solid var(--mx-border); font-size: 0.875rem;">
        ${u.roles.join(', ') || 'No Roles'}
      </td>
      <td style="padding: 1rem; border-bottom: 1px solid var(--mx-border);">
        ${renderBadge({ label: u.status, tone: u.status === 'ACTIVE' ? 'success' : 'warning' })}
      </td>
      <td style="padding: 1rem; border-bottom: 1px solid var(--mx-border); text-align: right; display: flex; gap: 0.4rem; justify-content: flex-end; flex-wrap: wrap;">
        ${renderButton({ label: 'Manage Roles', size: 'sm', variant: 'outline', onClick: `manageRoles('${u.userId}', '${u.roles.join(',')}')` })}
        <button type="button" class="mx-btn mx-btn-sm ${u.staffAssignment ? 'mx-btn-secondary' : 'mx-btn-primary'}" onclick="manageStaff('${u.userId}', '${u.name}', '${u.staffAssignment?.role || ''}', '${u.staffAssignment?.status || ''}')">
          ${u.staffAssignment ? 'Staff Role' : '+ Assign Staff'}
        </button>
      </td>
    </tr>
  `).join('');

  const tableHtml = `
    <div style="background: var(--mx-surface-card); border-radius: var(--mx-radius-lg); border: 1px solid var(--mx-border); overflow: hidden;">
      <div style="padding: 1rem; border-bottom: 1px solid var(--mx-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h3 style="margin: 0; font-size: 1.125rem;">User Directory &amp; Staff Administration</h3>
          <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Manage platform users, roles, and conditional staff duty assignments</span>
        </div>
        <input type="text" id="searchInput" placeholder="Search users..." style="padding: 0.5rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm);" onkeydown="if(event.key === 'Enter') searchUsers(this.value)" />
      </div>
      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background: var(--mx-surface-muted);">
            <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">User Identity &amp; Staff Status</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Roles</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Status</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase; text-align: right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${usersRows || '<tr><td colspan="4" style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No users found.</td></tr>'}
        </tbody>
      </table>
    </div>

    <script>
      function searchUsers(query) {
        window.location.href = '/admin/users?q=' + encodeURIComponent(query);
      }

      async function manageStaff(userId, userName, currentRole, currentStatus) {
        const action = prompt(
          'Staff Role Management for: ' + userName + '\\n' +
          'Current Assignment: ' + (currentRole ? currentRole + ' (' + currentStatus + ')' : 'None') + '\\n\\n' +
          'Select Action:\\n' +
          '1. Assign / Change Staff Role\\n' +
          '2. Toggle Active / Inactive Status\\n' +
          '3. Remove Staff Role\\n\\n' +
          'Enter 1, 2, or 3:'
        );

        if (!action) return;

        if (action === '1') {
          const roleChoice = prompt(
            'Choose Staff Role for ' + userName + ':\\n' +
            '1. FIELD_OFFICER (Field Officer)\\n' +
            '2. WAREHOUSEMAN (Warehouse Manager)\\n' +
            '3. QUALITY_INSPECTOR (Quality Inspector)\\n' +
            '4. TRANSPORTER (Logistics / Transporter)\\n' +
            '5. FINANCIER (Finance Officer)\\n' +
            '6. CUSTOMER_CARE (Customer Support)\\n\\n' +
            'Enter role code or 1-6:'
          );
          if (!roleChoice) return;
          const roleMap = {
            '1': 'FIELD_OFFICER',
            '2': 'WAREHOUSEMAN',
            '3': 'QUALITY_INSPECTOR',
            '4': 'TRANSPORTER',
            '5': 'FINANCIER',
            '6': 'CUSTOMER_CARE'
          };
          const resolvedRole = roleMap[roleChoice.trim()] || roleChoice.trim().toUpperCase();
          try {
            const res = await fetch('/api/v1/admin/staff/assign', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: userId, role: resolvedRole })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to assign role');
            alert('✓ Staff role ' + resolvedRole + ' successfully assigned to ' + userName);
            window.location.reload();
          } catch (e) {
            alert('Error: ' + e.message);
          }
        } else if (action === '2') {
          if (!currentRole) {
            alert('User does not have an active staff role to toggle.');
            return;
          }
          const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
          try {
            const res = await fetch('/api/v1/admin/staff/toggle-status', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: userId, status: newStatus })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update status');
            alert('✓ Staff status updated to ' + newStatus);
            window.location.reload();
          } catch (e) {
            alert('Error: ' + e.message);
          }
        } else if (action === '3') {
          if (!confirm('Are you sure you want to completely remove staff privileges from ' + userName + '?')) return;
          try {
            const res = await fetch('/api/v1/admin/staff/remove', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: userId })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to remove role');
            alert('✓ Staff assignment successfully removed.');
            window.location.reload();
          } catch (e) {
            alert('Error: ' + e.message);
          }
        }
      }

      async function manageRoles(userId, currentRoles) {
        const newRolesStr = prompt('Enter comma-separated roles for this user:', currentRoles);
        if (newRolesStr === null) return;
        
        const roles = newRolesStr.split(',').map(r => r.trim()).filter(Boolean);
        
        try {
          const res = await fetch('/api/v1/admin/users/' + userId + '/roles', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + localStorage.getItem('matip_token')
            },
            body: JSON.stringify({ roles })
          });
          
          const data = await res.json();
          if (data.success) {
            alert('Roles updated successfully.');
            window.location.reload();
          } else {
            alert('Error: ' + data.error);
          }
        } catch(e) {
          alert('Network Error');
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'User Administration',
    description: 'Manage platform users, roles, and status.',
    activeNavId: 'admin_users',
    user: userContext,
    content: tableHtml
  });
}

export function renderAdminAuditPage(auditLogs: any[], userContext: any): string {
  const rows = auditLogs.reverse().map((log: any) => `
    <tr>
      <td style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border); font-family: var(--mx-font-mono); font-size: 0.75rem; color: var(--mx-text-muted);">
        ${new Date(log.timestamp).toLocaleString()}
      </td>
      <td style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-weight: 600; font-size: 0.875rem;">${log.eventType}</span>
      </td>
      <td style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border); font-family: var(--mx-font-mono); font-size: 0.75rem;">
        ${log.entityId}
      </td>
      <td style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border); font-size: 0.75rem; color: var(--mx-text-muted); max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title='${JSON.stringify(log.payload)}'>
        ${JSON.stringify(log.payload)}
      </td>
      <td style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border); font-family: var(--mx-font-mono); font-size: 0.65rem; color: var(--mx-success-solid);">
        ${log.hash.substring(0, 16)}...
      </td>
    </tr>
  `).join('');

  const html = `
    ${renderCard({
      title: 'Cryptographic Audit Journal',
      icon: 'shield-check',
      content: `
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
              <tr style="background: var(--mx-surface-muted);">
                <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Timestamp</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Action / Event</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Target Entity</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Payload Snapshot</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-muted); text-transform: uppercase;">Block Hash</th>
              </tr>
            </thead>
            <tbody>
              ${rows || '<tr><td colspan="5" style="padding: 2rem; text-align: center;">No audit logs available.</td></tr>'}
            </tbody>
          </table>
        </div>
      `
    })}
  `;

  return renderAppShell({
    title: 'Audit & Security Center',
    description: 'Immutable transaction log and platform security events.',
    activeNavId: 'admin_audit',
    user: userContext,
    content: html
  });
}
