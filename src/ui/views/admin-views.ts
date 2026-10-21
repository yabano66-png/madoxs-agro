import { renderAppShell, escapeHtml } from '../components/shell.ts';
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
        <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" data-user-id="${u.userId}" data-user-name="${escapeHtml(u.name || '')}" data-user-roles="${escapeHtml(u.roles.join(','))}" onclick="openRolesModalFromButton(this)">
          Manage Roles
        </button>
        <button type="button" class="mx-btn mx-btn-sm ${u.staffAssignment ? 'mx-btn-secondary' : 'mx-btn-primary'}" data-user-id="${u.userId}" data-user-name="${escapeHtml(u.name || '')}" data-staff-role="${escapeHtml(u.staffAssignment?.role || '')}" data-staff-status="${escapeHtml(u.staffAssignment?.status || '')}" data-staff-station="${escapeHtml(u.staffAssignment?.stationOrRegion || '')}" data-staff-dept="${escapeHtml(u.staffAssignment?.department || '')}" onclick="openStaffModalFromButton(this)">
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

    <!-- Staff Role Management Modal Popup -->
    <div id="staff-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;" onclick="if(event.target===this) closeStaffModal()">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 500px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Assign Staff Duty Role</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffModal()" style="padding: 0.25rem 0.6rem;">&times;</button>
        </div>

        <div style="background: var(--mx-surface-muted); padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
          <div style="font-weight: 700; font-size: 0.95rem; color: var(--mx-text-heading);" id="staffTargetUserName">User Name</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;" id="staffTargetUserCurrent">Current: None</div>
        </div>

        <form id="staffRoleForm" onsubmit="submitStaffAssignment(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <input type="hidden" id="staffTargetUserId" value="" />
          <input type="hidden" id="staffCurrentStatusVal" value="" />

          <div>
            <label for="staffRoleSelect" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.85rem;">Select Staff Role *</label>
            <select id="staffRoleSelect" class="mx-input" required style="width: 100%;">
              <option value="">-- Choose Role --</option>
              <option value="FIELD_OFFICER">Field Officer (Farmer visits, harvest logs &amp; inputs)</option>
              <option value="WAREHOUSEMAN">Warehouse Manager (Intake scales &amp; stock management)</option>
              <option value="QUALITY_INSPECTOR">Quality Inspector (Grading, moisture &amp; certification)</option>
              <option value="TRANSPORTER">Transporter / Logistics (Consignment transit &amp; POD)</option>
              <option value="FINANCIER">Finance Officer (Disbursal audits &amp; reconciliations)</option>
              <option value="CUSTOMER_CARE">Customer Support &amp; Care (Ticketing &amp; resolution)</option>
            </select>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="staffStationInput" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.825rem;">Station / Hub Region</label>
              <input type="text" id="staffStationInput" class="mx-input" placeholder="e.g. Kano Hub, Kaduna" style="width: 100%;" />
            </div>
            <div>
              <label for="staffDeptInput" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.825rem;">Department</label>
              <input type="text" id="staffDeptInput" class="mx-input" placeholder="e.g. Operations, Logistics" style="width: 100%;" />
            </div>
          </div>

          <div id="staffModalStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-top: 0.6rem; flex-wrap: wrap;">
            <div id="staffExistingActions" style="display: none; gap: 0.4rem;">
              <button type="button" id="btnToggleStaffStatus" class="mx-btn mx-btn-outline mx-btn-sm" onclick="toggleStaffStatus()">Deactivate</button>
              <button type="button" class="mx-btn mx-btn-danger mx-btn-sm" onclick="removeStaffAssignment()">Remove</button>
            </div>
            <div style="display: flex; gap: 0.5rem; margin-left: auto;">
              <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffModal()">Cancel</button>
              <button type="submit" id="btnSaveStaff" class="mx-btn mx-btn-primary">Save Staff Role</button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- Manage Platform Roles Modal Popup -->
    <div id="roles-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;" onclick="if(event.target===this) closeRolesModal()">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 540px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Manage Platform Roles</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeRolesModal()" style="padding: 0.25rem 0.6rem;">&times;</button>
        </div>

        <div style="background: var(--mx-surface-muted); padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
          <div style="font-weight: 700; font-size: 0.95rem; color: var(--mx-text-heading);" id="rolesTargetUserName">User Name</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.2rem;">Select platform access roles to assign to this member:</div>
        </div>

        <form id="userRolesForm" onsubmit="submitUserRoles(event)" style="display: flex; flex-direction: column; gap: 1rem;">
          <input type="hidden" id="rolesTargetUserId" value="" />

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="MADOX_ADMIN" />
              <span><strong>MADOX_ADMIN</strong><br><small style="color:var(--mx-text-muted);">Super Admin</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="ORGANIZATION_ADMIN" />
              <span><strong>ORGANIZATION_ADMIN</strong><br><small style="color:var(--mx-text-muted);">Corporate Lead</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="SUPPLIER" />
              <span><strong>SUPPLIER</strong><br><small style="color:var(--mx-text-muted);">Vendor / Supplier</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="BUYER" />
              <span><strong>BUYER</strong><br><small style="color:var(--mx-text-muted);">Personal / Offtaker</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="FIELD_OFFICER" />
              <span><strong>FIELD_OFFICER</strong><br><small style="color:var(--mx-text-muted);">Field Operations</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="WAREHOUSEMAN" />
              <span><strong>WAREHOUSEMAN</strong><br><small style="color:var(--mx-text-muted);">Warehouse Custody</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="QUALITY_INSPECTOR" />
              <span><strong>QUALITY_INSPECTOR</strong><br><small style="color:var(--mx-text-muted);">Inspection &amp; Grade</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="TRANSPORTER" />
              <span><strong>TRANSPORTER</strong><br><small style="color:var(--mx-text-muted);">Logistics &amp; Fleet</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="FINANCIER" />
              <span><strong>FINANCIER</strong><br><small style="color:var(--mx-text-muted);">Finance &amp; Audit</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="CUSTOMER_CARE" />
              <span><strong>CUSTOMER_CARE</strong><br><small style="color:var(--mx-text-muted);">Customer Support</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="FARMER" />
              <span><strong>FARMER</strong><br><small style="color:var(--mx-text-muted);">Outgrower / Farmer</small></span>
            </label>
            <label style="display: flex; align-items: flex-start; gap: 0.45rem; padding: 0.5rem 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.825rem; cursor: pointer; background: var(--mx-surface);">
              <input type="checkbox" name="platformRole" value="COOPERATIVE" />
              <span><strong>COOPERATIVE</strong><br><small style="color:var(--mx-text-muted);">Cooperative Cluster</small></span>
            </label>
          </div>

          <div id="rolesModalStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeRolesModal()">Cancel</button>
            <button type="submit" id="btnSaveRoles" class="mx-btn mx-btn-primary">Save Platform Roles</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function searchUsers(query) {
        window.location.href = '/admin/users?q=' + encodeURIComponent(query);
      }

      function openStaffModalFromButton(btn) {
        var userId = btn.getAttribute('data-user-id');
        var userName = btn.getAttribute('data-user-name');
        var currentRole = btn.getAttribute('data-staff-role');
        var currentStatus = btn.getAttribute('data-staff-status');
        var station = btn.getAttribute('data-staff-station');
        var department = btn.getAttribute('data-staff-dept');
        manageStaff(userId, userName, currentRole, currentStatus, station, department);
      }

      function openRolesModalFromButton(btn) {
        var userId = btn.getAttribute('data-user-id');
        var userName = btn.getAttribute('data-user-name');
        var currentRoles = btn.getAttribute('data-user-roles');
        manageRoles(userId, currentRoles, userName);
      }

      function manageStaff(userId, userName, currentRole, currentStatus, station, department) {
        document.getElementById('staffTargetUserId').value = userId;
        document.getElementById('staffTargetUserName').textContent = userName || userId;
        document.getElementById('staffCurrentStatusVal').value = currentStatus || '';
        document.getElementById('staffStationInput').value = station || '';
        document.getElementById('staffDeptInput').value = department || '';

        var currentInfo = currentRole
          ? 'Current Assignment: <strong style="color:var(--mx-brand-primary);">' + currentRole + '</strong> (' + (currentStatus || 'ACTIVE') + ')'
          : 'No active staff assignment yet';
        document.getElementById('staffTargetUserCurrent').innerHTML = currentInfo;

        var roleSelect = document.getElementById('staffRoleSelect');
        if (roleSelect) roleSelect.value = currentRole || '';

        var existingActions = document.getElementById('staffExistingActions');
        var btnToggle = document.getElementById('btnToggleStaffStatus');
        if (currentRole) {
          existingActions.style.display = 'flex';
          if (btnToggle) {
            btnToggle.textContent = currentStatus === 'ACTIVE' ? 'Deactivate' : 'Activate';
          }
        } else {
          existingActions.style.display = 'none';
        }

        var msgEl = document.getElementById('staffModalStatusMsg');
        if (msgEl) msgEl.style.display = 'none';

        var btn = document.getElementById('btnSaveStaff');
        if (btn) { btn.disabled = false; btn.textContent = 'Save Staff Role'; }

        document.getElementById('staff-modal').style.display = 'flex';
      }

      function closeStaffModal() {
        document.getElementById('staff-modal').style.display = 'none';
      }

      async function submitStaffAssignment(e) {
        e.preventDefault();
        var userId = document.getElementById('staffTargetUserId').value;
        var role = document.getElementById('staffRoleSelect').value;
        var station = document.getElementById('staffStationInput').value.trim();
        var department = document.getElementById('staffDeptInput').value.trim();
        var msgEl = document.getElementById('staffModalStatusMsg');
        var btn = document.getElementById('btnSaveStaff');

        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Saving staff assignment...';
        if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/api/v1/admin/staff/assign', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ userId: userId, role: role, stationOrRegion: station, department: department }),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to assign role');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ Staff role ' + role + ' successfully assigned!';
          setTimeout(function() { window.location.reload(); }, 900);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to assign staff role';
          if (btn) { btn.disabled = false; btn.textContent = 'Save Staff Role'; }
        }
      }

      async function toggleStaffStatus() {
        var userId = document.getElementById('staffTargetUserId').value;
        var currentStatus = document.getElementById('staffCurrentStatusVal').value;
        var newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        var msgEl = document.getElementById('staffModalStatusMsg');

        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Updating staff status to ' + newStatus + '...';

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/api/v1/admin/staff/toggle-status', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ userId: userId, status: newStatus }),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update status');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ Staff status updated to ' + newStatus + '!';
          setTimeout(function() { window.location.reload(); }, 900);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to update status';
        }
      }

      async function removeStaffAssignment() {
        if (!confirm('Are you sure you want to completely remove staff privileges from this user?')) return;
        var userId = document.getElementById('staffTargetUserId').value;
        var msgEl = document.getElementById('staffModalStatusMsg');

        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Removing staff assignment...';

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/api/v1/admin/staff/remove', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ userId: userId }),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to remove role');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ Staff assignment successfully removed!';
          setTimeout(function() { window.location.reload(); }, 900);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to remove staff assignment';
        }
      }

      function manageRoles(userId, currentRoles, userName) {
        document.getElementById('rolesTargetUserId').value = userId;
        document.getElementById('rolesTargetUserName').textContent = userName || userId;

        var activeRoles = (currentRoles || '').split(',').map(function(r) { return r.trim(); });
        var checkboxes = document.querySelectorAll('input[name="platformRole"]');
        checkboxes.forEach(function(cb) {
          cb.checked = activeRoles.includes(cb.value);
        });

        var msgEl = document.getElementById('rolesModalStatusMsg');
        if (msgEl) msgEl.style.display = 'none';

        var btn = document.getElementById('btnSaveRoles');
        if (btn) { btn.disabled = false; btn.textContent = 'Save Platform Roles'; }

        document.getElementById('roles-modal').style.display = 'flex';
      }

      function closeRolesModal() {
        document.getElementById('roles-modal').style.display = 'none';
      }

      async function submitUserRoles(e) {
        e.preventDefault();
        var userId = document.getElementById('rolesTargetUserId').value;
        var checkboxes = document.querySelectorAll('input[name="platformRole"]:checked');
        var roles = Array.from(checkboxes).map(function(cb) { return cb.value; });
        var msgEl = document.getElementById('rolesModalStatusMsg');
        var btn = document.getElementById('btnSaveRoles');

        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Saving platform roles...';
        if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/api/v1/admin/users/' + userId + '/roles', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ roles: roles }),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update roles');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ Platform roles updated successfully!';
          setTimeout(function() { window.location.reload(); }, 900);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to update roles';
          if (btn) { btn.disabled = false; btn.textContent = 'Save Platform Roles'; }
        }
      }

      window.openStaffModalFromButton = openStaffModalFromButton;
      window.openRolesModalFromButton = openRolesModalFromButton;
      window.manageStaff = manageStaff;
      window.manageRoles = manageRoles;
      window.closeStaffModal = closeStaffModal;
      window.closeRolesModal = closeRolesModal;
      window.submitStaffAssignment = submitStaffAssignment;
      window.submitUserRoles = submitUserRoles;
      window.toggleStaffStatus = toggleStaffStatus;
      window.removeStaffAssignment = removeStaffAssignment;

      window.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
          closeStaffModal();
          closeRolesModal();
        }
      });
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
