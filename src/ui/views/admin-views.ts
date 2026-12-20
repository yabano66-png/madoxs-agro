import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderButton } from '../components/buttons.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';
import type { AuthSlideImage, SlideCategory } from '../../types/slideshow.ts';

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

export function renderAdminSlideshowPage(
  slides: AuthSlideImage[],
  userContext: any,
  notice?: { type: 'success' | 'error' | 'info'; text: string }
): string {
  const activeCount = slides.filter(s => s.isActive).length;
  const categoriesCovered = Array.from(new Set(slides.map(s => s.category)));

  const getCategoryMeta = (cat: SlideCategory) => {
    switch (cat) {
      case 'farmer':
        return { label: '👨‍🌾 Farmers', color: '#166534', bg: '#dcfce7', border: '#bbf7d0' };
      case 'farm':
        return { label: '🚜 Farmland', color: '#075985', bg: '#e0f2fe', border: '#bae6fd' };
      case 'seed':
        return { label: '🌾 Seeds', color: '#854d0e', bg: '#fef9c3', border: '#fef08a' };
      case 'fertilizer':
        return { label: '🧪 Fertilizer', color: '#6b21a8', bg: '#f3e8ff', border: '#e9d5ff' };
      case 'plants':
        return { label: '🌱 Plants & Crops', color: '#15803d', bg: '#ecfdf5', border: '#a7f3d0' };
      default:
        return { label: '✨ Showcase', color: '#334155', bg: '#f1f5f9', border: '#e2e8f0' };
    }
  };

  const rows = slides.map(slide => {
    const meta = getCategoryMeta(slide.category);
    return `
      <tr>
        <td style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--mx-border); vertical-align: middle;">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 80px; height: 50px; border-radius: 8px; overflow: hidden; background: #0c2b24; flex-shrink: 0; border: 1px solid var(--mx-border); box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <img src="${escapeHtml(slide.imageUrl)}" alt="${escapeHtml(slide.title)}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/assets/logo.png'; this.style.padding='6px';">
            </div>
            <div>
              <strong style="display: block; font-size: 0.925rem; color: var(--mx-text-heading);">${escapeHtml(slide.title)}</strong>
              <span style="font-size: 0.775rem; color: var(--mx-text-muted); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; max-width: 380px;">${escapeHtml(slide.subtitle)}</span>
              <a href="${escapeHtml(slide.imageUrl)}" target="_blank" style="font-size: 0.72rem; color: #15966a; text-decoration: none; display: inline-flex; align-items: center; gap: 0.2rem; margin-top: 0.2rem;">
                Open Image URL &rarr;
              </a>
            </div>
          </div>
        </td>
        <td style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--mx-border); vertical-align: middle;">
          <span style="display: inline-block; padding: 0.25rem 0.65rem; border-radius: 20px; font-size: 0.75rem; font-weight: 700; color: ${meta.color}; background: ${meta.bg}; border: 1px solid ${meta.border};">
            ${meta.label}
          </span>
        </td>
        <td style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--mx-border); vertical-align: middle; text-align: center;">
          <span style="display: inline-block; width: 28px; height: 28px; line-height: 28px; border-radius: 50%; background: var(--mx-surface-muted); font-weight: 700; font-size: 0.825rem; color: var(--mx-text-heading); border: 1px solid var(--mx-border);">
            ${slide.order}
          </span>
        </td>
        <td style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--mx-border); vertical-align: middle;">
          ${slide.isActive
            ? `<span class="mx-badge mx-badge--success" style="font-weight: 700; font-size: 0.75rem;">● Active in Slide</span>`
            : `<span class="mx-badge mx-badge--warning" style="font-weight: 600; font-size: 0.75rem;">○ Inactive (Hidden)</span>`
          }
        </td>
        <td style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--mx-border); vertical-align: middle; text-align: right;">
          <div style="display: flex; gap: 0.35rem; justify-content: flex-end; align-items: center;">
            <button type="button" class="mx-btn mx-btn-sm ${slide.isActive ? 'mx-btn-outline' : 'mx-btn-secondary'}" onclick="toggleSlideStatus('${slide.id}', ${slide.isActive})">
              ${slide.isActive ? 'Deactivate' : 'Activate'}
            </button>
            <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick='openEditSlideModal(${JSON.stringify(slide).replace(/'/g, "&#39;")})'>
              Edit
            </button>
            <button type="button" class="mx-btn mx-btn-sm mx-btn-danger" onclick="confirmDeleteSlide('${slide.id}', '${escapeHtml(slide.title).replace(/'/g, "\\'")}')">
              Delete
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // Live interactive preview HTML
  const activeSlidesForPreview = slides.filter(s => s.isActive);
  const previewSlidesHtml = (activeSlidesForPreview.length > 0 ? activeSlidesForPreview : slides).map((s, idx) => {
    const meta = getCategoryMeta(s.category);
    return `
      <div class="preview-slide ${idx === 0 ? 'active' : ''}" style="background-image: url('${escapeHtml(s.imageUrl)}');">
        <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(12,43,36,0.2) 0%, rgba(7,26,22,0.88) 100%);"></div>
        <div style="position: relative; z-index: 2; padding: 0.85rem 1rem; display: flex; justify-content: space-between; align-items: center;">
          <span style="background: rgba(12,43,36,0.85); backdrop-filter: blur(6px); color: #a7f3d0; font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.65rem; border-radius: 16px; border: 1px solid rgba(255,255,255,0.2);">
            ${meta.label}
          </span>
          <span style="background: rgba(0,0,0,0.6); color: #cbd5e1; font-size: 0.72rem; padding: 0.2rem 0.5rem; border-radius: 10px;">
            ${idx + 1} / ${(activeSlidesForPreview.length > 0 ? activeSlidesForPreview : slides).length}
          </span>
        </div>
        <div style="position: relative; z-index: 2; padding: 1rem 1.25rem 0.85rem; color: #ffffff;">
          <h4 style="margin: 0 0 0.25rem; font-size: 1.05rem; font-weight: 800; color: #ffffff;">${escapeHtml(s.title)}</h4>
          <p style="margin: 0; font-size: 0.775rem; color: #cbd5e1; line-height: 1.4;">${escapeHtml(s.subtitle)}</p>
        </div>
      </div>
    `;
  }).join('');

  const html = `
    ${notice ? `
      <div class="mx-alert mx-alert--${notice.type === 'success' ? 'success' : notice.type === 'error' ? 'danger' : 'info'}" style="margin-bottom: 1.5rem; border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <strong>${notice.type === 'success' ? '✓ Success: ' : notice.type === 'error' ? '⚠ Error: ' : 'ℹ Notice: '}</strong>
        ${escapeHtml(notice.text)}
      </div>
    ` : ''}

    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.75rem; flex-wrap: wrap; gap: 1rem;">
      <div>
        <h2 style="margin: 0; font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); display: flex; align-items: center; gap: 0.5rem;">
          ${renderIcon('image', { size: 24 })}
          Auth &amp; Login Slideshow Manager
        </h2>
        <p style="margin: 0.25rem 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
          Control the revolving showcase of farmers, farms, seeds, fertilizer, and plants displayed on Sign In and Create Account pages.
        </p>
      </div>

      <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
        <a href="/login" target="_blank" class="mx-btn mx-btn-sm mx-btn-outline" style="text-decoration: none;">
          ${renderIcon('external-link', { size: 14 })} View Live Login Page
        </a>
        <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="openResetModal()">
          ${renderIcon('refresh', { size: 14 })} Reset to Default Pictures
        </button>
        <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="openAddSlideModal()">
          ${renderIcon('plus', { size: 14 })} + Add Picture
        </button>
      </div>
    </div>

    <!-- Quick Metrics & Live Preview Grid -->
    <div style="display: grid; grid-template-columns: 1fr 380px; gap: 1.5rem; margin-bottom: 2rem;">
      <div style="display: flex; flex-direction: column; gap: 1.25rem;">
        <!-- Stats cards row -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem;">
          <div style="background: var(--mx-surface-card); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem; box-shadow: var(--mx-shadow-sm);">
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Total Pictures</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${slides.length}</div>
          </div>
          <div style="background: var(--mx-surface-card); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem; box-shadow: var(--mx-shadow-sm);">
            <span style="font-size: 0.75rem; color: #166534; text-transform: uppercase; font-weight: 700;">Active in Slide</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: #15803d; margin-top: 0.25rem;">${activeCount}</div>
          </div>
          <div style="background: var(--mx-surface-card); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem; box-shadow: var(--mx-shadow-sm);">
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Categories</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--mx-brand-primary-dark); margin-top: 0.25rem;">${categoriesCovered.length}</div>
          </div>
        </div>

        <!-- Guidance Card -->
        <div style="background: rgba(21, 150, 106, 0.05); border: 1px solid rgba(21, 150, 106, 0.2); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; font-size: 0.85rem; color: var(--mx-text-body); line-height: 1.5;">
          <strong style="color: #065f46; display: block; margin-bottom: 0.35rem; font-size: 0.9rem;">
            💡 How the Slideshow Works on Sign In &amp; Register Pages
          </strong>
          Active pictures automatically cycle every 4.5 seconds on the split-screen authentication hero banner.
          You can add any high-resolution image URL, customize the title and description, reorder the sequence, or toggle individual pictures on or off.
          The contact details (<code style="font-size: 0.78rem;">Support: Madoxconsult@gmail.com • +234 916 704 1994</code>) and platform copyright remain securely displayed beneath the slideshow on all authentication pages.
        </div>
      </div>

      <!-- Live Interactive Mockup Widget -->
      <div style="background: var(--mx-surface-card); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 1.25rem; box-shadow: var(--mx-shadow-sm);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
          <span style="font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading);">Live Carousel Preview</span>
          <span class="mx-badge mx-badge--success" style="font-size: 0.7rem; font-weight: 700;">Live Feed</span>
        </div>
        
        <div id="adminLivePreview" style="position: relative; width: 100%; height: 210px; border-radius: 12px; overflow: hidden; background: #0c2b24; border: 1px solid rgba(255,255,255,0.15);">
          ${previewSlidesHtml}
          
          <button type="button" onclick="adminPreviewPrev()" style="position: absolute; left: 8px; top: 50%; transform: translateY(-50%); width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 5;">
            &larr;
          </button>
          <button type="button" onclick="adminPreviewNext()" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 5;">
            &rarr;
          </button>
        </div>
        <span style="font-size: 0.725rem; color: var(--mx-text-muted); display: block; text-align: center; margin-top: 0.5rem;">
          Shows active pictures running live on <a href="/login" target="_blank" style="color: #15966a;">/login</a> &amp; <a href="/register" target="_blank" style="color: #15966a;">/register</a>
        </span>
      </div>
    </div>

    <!-- Slides Table -->
    <div style="background: var(--mx-surface-card); border-radius: var(--mx-radius-lg); border: 1px solid var(--mx-border); overflow: hidden; box-shadow: var(--mx-shadow-sm);">
      <div style="padding: 1rem 1.25rem; border-bottom: 1px solid var(--mx-border); display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h3 style="margin: 0; font-size: 1.1rem; color: var(--mx-text-heading);">All Slideshow Pictures</h3>
          <span style="font-size: 0.775rem; color: var(--mx-text-muted);">Manage photo list, captions, display sequence, and visibility</span>
        </div>
        <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="openAddSlideModal()">
          + Add New Picture
        </button>
      </div>

      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: var(--mx-surface-muted);">
              <th style="padding: 0.75rem 1rem; font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase;">Image &amp; Details</th>
              <th style="padding: 0.75rem 1rem; font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase;">Category</th>
              <th style="padding: 0.75rem 1rem; font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase; text-align: center;">Order</th>
              <th style="padding: 0.75rem 1rem; font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase;">Status</th>
              <th style="padding: 0.75rem 1rem; font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase; text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="5" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No pictures configured. Click "Reset to Default Pictures" or "+ Add Picture" to populate.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>

    <!-- ADD SLIDE MODAL -->
    <div id="addSlideModal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 10000; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
      <div style="background: var(--mx-surface); border-radius: 16px; max-width: 580px; width: 100%; padding: 1.75rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); max-height: 90vh; overflow-y: auto; border: 1px solid var(--mx-border);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: var(--mx-text-heading);">Add Picture to Slideshow</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeAddSlideModal()" style="padding: 0.25rem 0.6rem;">&times;</button>
        </div>

        <form id="addSlideForm" onsubmit="submitAddSlide(event)" style="display: flex; flex-direction: column; gap: 1rem;">
          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Select Agricultural Category *</label>
            <select id="addSlideCategory" class="mx-input" required style="width: 100%;" onchange="handleCategoryPresetChange(this.value)">
              <option value="farmer">👨‍🌾 Farmers (Harvesting &amp; Field Producers)</option>
              <option value="farm">🚜 Farmland (Parcels, Green Fields &amp; Terraces)</option>
              <option value="seed">🌾 Seeds (Certified High-Yield Varieties)</option>
              <option value="fertilizer">🧪 Fertilizer (NPK, Urea &amp; Soil Enrichment)</option>
              <option value="plants">🌱 Plants &amp; Crops (Sprouting Shoots &amp; Foliage)</option>
              <option value="other">✨ Other Agricultural Infrastructure</option>
            </select>
          </div>

          <!-- Quick presets bar -->
          <div>
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted); display: block; margin-bottom: 0.35rem;">
              Quick Pick Curated Photos:
            </span>
            <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
              <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 0.72rem; padding: 3px 8px;" onclick="applyPreset('farmer')">👨‍🌾 Farmer</button>
              <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 0.72rem; padding: 3px 8px;" onclick="applyPreset('farm')">🚜 Farmland</button>
              <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 0.72rem; padding: 3px 8px;" onclick="applyPreset('seed')">🌾 Seed</button>
              <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 0.72rem; padding: 3px 8px;" onclick="applyPreset('fertilizer')">🧪 Fertilizer</button>
              <button type="button" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 0.72rem; padding: 3px 8px;" onclick="applyPreset('plants')">🌱 Plants</button>
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Image URL *</label>
            <input type="url" id="addSlideImageUrl" class="mx-input" required placeholder="https://images.unsplash.com/... or https://..." style="width: 100%;" oninput="updateAddImagePreview(this.value)">
            <div id="addImagePreviewBox" style="margin-top: 0.5rem; height: 120px; border-radius: 8px; overflow: hidden; background: #0c2b24; border: 1px solid var(--mx-border); display: flex; align-items: center; justify-content: center; color: #a7f3d0; font-size: 0.78rem;">
              <span>Live image preview will appear here</span>
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Title / Headline *</label>
            <input type="text" id="addSlideTitle" class="mx-input" required placeholder="e.g. Dedicated Empowered Farmers" style="width: 100%;">
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Subtitle / Description *</label>
            <textarea id="addSlideSubtitle" class="mx-input" required rows="2" placeholder="Brief description visible on the slide card..." style="width: 100%;"></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: center;">
            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Display Order</label>
              <input type="number" id="addSlideOrder" class="mx-input" value="${slides.length + 1}" min="1" max="99" style="width: 100%;">
            </div>
            <div style="padding-top: 1.25rem;">
              <label style="display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 0.85rem; cursor: pointer;">
                <input type="checkbox" id="addSlideIsActive" checked style="width: 16px; height: 16px; accent-color: #10b981;">
                Active (Show in slide)
              </label>
            </div>
          </div>

          <div id="addSlideMsg" style="display: none; padding: 0.65rem 0.85rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeAddSlideModal()">Cancel</button>
            <button type="submit" class="mx-btn mx-btn-primary" id="addSlideSubmitBtn">Save Picture to Slide</button>
          </div>
        </form>
      </div>
    </div>

    <!-- EDIT SLIDE MODAL -->
    <div id="editSlideModal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 10000; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
      <div style="background: var(--mx-surface); border-radius: 16px; max-width: 580px; width: 100%; padding: 1.75rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); max-height: 90vh; overflow-y: auto; border: 1px solid var(--mx-border);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: var(--mx-text-heading);">Edit Slideshow Picture</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeEditSlideModal()" style="padding: 0.25rem 0.6rem;">&times;</button>
        </div>

        <form id="editSlideForm" onsubmit="submitEditSlide(event)" style="display: flex; flex-direction: column; gap: 1rem;">
          <input type="hidden" id="editSlideId" value="">

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Select Agricultural Category *</label>
            <select id="editSlideCategory" class="mx-input" required style="width: 100%;">
              <option value="farmer">👨‍🌾 Farmers (Harvesting &amp; Field Producers)</option>
              <option value="farm">🚜 Farmland (Parcels, Green Fields &amp; Terraces)</option>
              <option value="seed">🌾 Seeds (Certified High-Yield Varieties)</option>
              <option value="fertilizer">🧪 Fertilizer (NPK, Urea &amp; Soil Enrichment)</option>
              <option value="plants">🌱 Plants &amp; Crops (Sprouting Shoots &amp; Foliage)</option>
              <option value="other">✨ Other Agricultural Infrastructure</option>
            </select>
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Image URL *</label>
            <input type="url" id="editSlideImageUrl" class="mx-input" required placeholder="https://..." style="width: 100%;" oninput="updateEditImagePreview(this.value)">
            <div id="editImagePreviewBox" style="margin-top: 0.5rem; height: 120px; border-radius: 8px; overflow: hidden; background: #0c2b24; border: 1px solid var(--mx-border); display: flex; align-items: center; justify-content: center;">
              <img id="editImagePreviewImg" src="" style="width: 100%; height: 100%; object-fit: cover;">
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Title / Headline *</label>
            <input type="text" id="editSlideTitle" class="mx-input" required style="width: 100%;">
          </div>

          <div>
            <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Subtitle / Description *</label>
            <textarea id="editSlideSubtitle" class="mx-input" required rows="2" style="width: 100%;"></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: center;">
            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.35rem; font-size: 0.85rem;">Display Order</label>
              <input type="number" id="editSlideOrder" class="mx-input" min="1" max="99" style="width: 100%;">
            </div>
            <div style="padding-top: 1.25rem;">
              <label style="display: inline-flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 0.85rem; cursor: pointer;">
                <input type="checkbox" id="editSlideIsActive" style="width: 16px; height: 16px; accent-color: #10b981;">
                Active (Show in slide)
              </label>
            </div>
          </div>

          <div id="editSlideMsg" style="display: none; padding: 0.65rem 0.85rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeEditSlideModal()">Cancel</button>
            <button type="submit" class="mx-btn mx-btn-primary" id="editSlideSubmitBtn">Save Changes</button>
          </div>
        </form>
      </div>
    </div>

    <!-- RESET CONFIRMATION MODAL -->
    <div id="resetModal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 10000; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(4px);">
      <div style="background: var(--mx-surface); border-radius: 16px; max-width: 440px; width: 100%; padding: 1.5rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); border: 1px solid var(--mx-border);">
        <h3 style="margin: 0 0 0.5rem; font-size: 1.15rem; font-weight: 800; color: var(--mx-text-heading);">Reset to Default Gallery?</h3>
        <p style="margin: 0 0 1.25rem; font-size: 0.875rem; color: var(--mx-text-muted); line-height: 1.5;">
          This will restore the 5 standard high-resolution pictures for Farmers, Farmland, Seeds, Fertilizer, and Plants. Any custom slides will be replaced.
        </p>
        <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
          <button type="button" class="mx-btn mx-btn-secondary" onclick="closeResetModal()">Cancel</button>
          <button type="button" class="mx-btn mx-btn-danger" onclick="submitResetSlides()">Yes, Reset to Defaults</button>
        </div>
      </div>
    </div>

    <style>
      .preview-slide {
        position: absolute;
        inset: 0;
        opacity: 0;
        background-size: cover;
        background-position: center;
        transition: opacity 0.5s ease;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .preview-slide.active {
        opacity: 1;
      }
    </style>

    <script>
      var PRESETS = {
        farmer: {
          category: 'farmer',
          title: 'Dedicated Empowered Farmers',
          subtitle: 'Connecting smallholders and commercial producers with verified off-takers, guaranteed payments, and fair commodity pricing.',
          imageUrl: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80'
        },
        farm: {
          category: 'farm',
          title: 'Verified Farmland & Land Parcels',
          subtitle: 'GIS-mapped agricultural clusters, soil fertility classification, and seasonal harvest projections backed by verifiable coordinates.',
          imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80'
        },
        seed: {
          category: 'seed',
          title: 'Certified High-Yield Seeds',
          subtitle: 'Laboratory-tested, drought-resistant certified seed varieties tracked from breeder research stations straight to field distribution.',
          imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=80'
        },
        fertilizer: {
          category: 'fertilizer',
          title: 'Soil Nutrition & Quality Fertilizers',
          subtitle: 'Authentic NPK, urea blends, and organic soil enrichment inputs verified against counterfeiting with cryptographic traceability.',
          imageUrl: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=1200&q=80'
        },
        plants: {
          category: 'plants',
          title: 'Healthy Crop Growth & Thriving Plants',
          subtitle: 'Continuous agronomy monitoring, disease alerts, moisture tracking, and precision yield optimization from sprouting to harvest.',
          imageUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=80'
        }
      };

      function applyPreset(cat) {
        var p = PRESETS[cat];
        if (!p) return;
        document.getElementById('addSlideCategory').value = p.category;
        document.getElementById('addSlideTitle').value = p.title;
        document.getElementById('addSlideSubtitle').value = p.subtitle;
        document.getElementById('addSlideImageUrl').value = p.imageUrl;
        updateAddImagePreview(p.imageUrl);
      }

      function handleCategoryPresetChange(cat) {
        if (PRESETS[cat]) {
          var titleEl = document.getElementById('addSlideTitle');
          var subEl = document.getElementById('addSlideSubtitle');
          var imgEl = document.getElementById('addSlideImageUrl');
          if (!titleEl.value || Object.values(PRESETS).some(function(x) { return x.title === titleEl.value; })) {
            applyPreset(cat);
          }
        }
      }

      function updateAddImagePreview(url) {
        var box = document.getElementById('addImagePreviewBox');
        if (!url || !url.startsWith('http')) {
          box.innerHTML = '<span style="color:#a7f3d0; font-size:0.78rem;">Live image preview will appear here</span>';
          return;
        }
        box.innerHTML = '<img src="' + url.replace(/"/g, '&quot;') + '" style="width:100%; height:100%; object-fit:cover;" onerror="this.parentElement.innerHTML=\\'<span style=\\\\'color:#fca5a5; font-size:0.78rem;\\\\'>Could not load image from this URL</span>\\'">';
      }

      function updateEditImagePreview(url) {
        var img = document.getElementById('editImagePreviewImg');
        if (img) img.src = url;
      }

      function openAddSlideModal() {
        document.getElementById('addSlideModal').style.display = 'flex';
      }

      function closeAddSlideModal() {
        document.getElementById('addSlideModal').style.display = 'none';
      }

      function openEditSlideModal(slide) {
        document.getElementById('editSlideId').value = slide.id;
        document.getElementById('editSlideCategory').value = slide.category;
        document.getElementById('editSlideImageUrl').value = slide.imageUrl;
        document.getElementById('editSlideTitle').value = slide.title;
        document.getElementById('editSlideSubtitle').value = slide.subtitle;
        document.getElementById('editSlideOrder').value = slide.order;
        document.getElementById('editSlideIsActive').checked = !!slide.isActive;
        updateEditImagePreview(slide.imageUrl);
        document.getElementById('editSlideModal').style.display = 'flex';
      }

      function closeEditSlideModal() {
        document.getElementById('editSlideModal').style.display = 'none';
      }

      function openResetModal() {
        document.getElementById('resetModal').style.display = 'flex';
      }

      function closeResetModal() {
        document.getElementById('resetModal').style.display = 'none';
      }

      async function submitAddSlide(e) {
        e.preventDefault();
        var btn = document.getElementById('addSlideSubmitBtn');
        var msg = document.getElementById('addSlideMsg');
        btn.disabled = true;
        btn.textContent = 'Saving Picture...';
        msg.style.display = 'none';

        var payload = {
          category: document.getElementById('addSlideCategory').value,
          imageUrl: document.getElementById('addSlideImageUrl').value,
          title: document.getElementById('addSlideTitle').value,
          subtitle: document.getElementById('addSlideSubtitle').value,
          order: parseInt(document.getElementById('addSlideOrder').value, 10) || 1,
          isActive: document.getElementById('addSlideIsActive').checked
        };

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/admin/slideshow/add', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify(payload),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to add slide');
          msg.style.display = 'block';
          msg.style.background = '#ecfdf5';
          msg.style.color = '#065f46';
          msg.textContent = '✓ Picture added successfully to slideshow!';
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          msg.style.display = 'block';
          msg.style.background = '#fef2f2';
          msg.style.color = '#991b1b';
          msg.textContent = err.message || 'Error adding picture';
          btn.disabled = false;
          btn.textContent = 'Save Picture to Slide';
        }
      }

      async function submitEditSlide(e) {
        e.preventDefault();
        var id = document.getElementById('editSlideId').value;
        var btn = document.getElementById('editSlideSubmitBtn');
        var msg = document.getElementById('editSlideMsg');
        btn.disabled = true;
        btn.textContent = 'Saving Changes...';
        msg.style.display = 'none';

        var payload = {
          category: document.getElementById('editSlideCategory').value,
          imageUrl: document.getElementById('editSlideImageUrl').value,
          title: document.getElementById('editSlideTitle').value,
          subtitle: document.getElementById('editSlideSubtitle').value,
          order: parseInt(document.getElementById('editSlideOrder').value, 10) || 1,
          isActive: document.getElementById('editSlideIsActive').checked
        };

        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/admin/slideshow/' + encodeURIComponent(id) + '/edit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify(payload),
            credentials: 'same-origin'
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update slide');
          msg.style.display = 'block';
          msg.style.background = '#ecfdf5';
          msg.style.color = '#065f46';
          msg.textContent = '✓ Picture updated successfully!';
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          msg.style.display = 'block';
          msg.style.background = '#fef2f2';
          msg.style.color = '#991b1b';
          msg.textContent = err.message || 'Error updating picture';
          btn.disabled = false;
          btn.textContent = 'Save Changes';
        }
      }

      async function toggleSlideStatus(id, currentStatus) {
        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/admin/slideshow/' + encodeURIComponent(id) + '/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            credentials: 'same-origin'
          });
          if (res.ok) {
            window.location.reload();
          } else {
            var data = await res.json();
            alert(data.error || 'Failed to toggle status');
          }
        } catch (err) {
          alert('Network error toggling status');
        }
      }

      async function confirmDeleteSlide(id, title) {
        if (!confirm('Are you sure you want to remove picture "' + title + '" from the slideshow?')) {
          return;
        }
        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/admin/slideshow/' + encodeURIComponent(id) + '/delete', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            credentials: 'same-origin'
          });
          if (res.ok) {
            window.location.reload();
          } else {
            var data = await res.json();
            alert(data.error || 'Failed to delete slide');
          }
        } catch (err) {
          alert('Network error deleting slide');
        }
      }

      async function submitResetSlides() {
        try {
          var token = localStorage.getItem('matip_token');
          var res = await fetch('/admin/slideshow/reset', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            credentials: 'same-origin'
          });
          if (res.ok) {
            window.location.reload();
          } else {
            var data = await res.json();
            alert(data.error || 'Failed to reset slideshow');
          }
        } catch (err) {
          alert('Network error resetting slideshow');
        }
      }

      // Live preview carousel cycling
      var adminPreviewIndex = 0;
      function showAdminPreviewSlide(idx) {
        var slides = document.querySelectorAll('#adminLivePreview .preview-slide');
        if (!slides.length) return;
        if (idx < 0) idx = slides.length - 1;
        if (idx >= slides.length) idx = 0;
        adminPreviewIndex = idx;
        slides.forEach(function(s, i) {
          if (i === adminPreviewIndex) s.classList.add('active');
          else s.classList.remove('active');
        });
      }
      function adminPreviewPrev() { showAdminPreviewSlide(adminPreviewIndex - 1); }
      function adminPreviewNext() { showAdminPreviewSlide(adminPreviewIndex + 1); }

      setInterval(function() {
        adminPreviewNext();
      }, 3500);

      window.openAddSlideModal = openAddSlideModal;
      window.closeAddSlideModal = closeAddSlideModal;
      window.openEditSlideModal = openEditSlideModal;
      window.closeEditSlideModal = closeEditSlideModal;
      window.openResetModal = openResetModal;
      window.closeResetModal = closeResetModal;
      window.submitAddSlide = submitAddSlide;
      window.submitEditSlide = submitEditSlide;
      window.toggleSlideStatus = toggleSlideStatus;
      window.confirmDeleteSlide = confirmDeleteSlide;
      window.submitResetSlides = submitResetSlides;
      window.applyPreset = applyPreset;
      window.handleCategoryPresetChange = handleCategoryPresetChange;
      window.updateAddImagePreview = updateAddImagePreview;
      window.updateEditImagePreview = updateEditImagePreview;
      window.adminPreviewPrev = adminPreviewPrev;
      window.adminPreviewNext = adminPreviewNext;
    </script>
  `;

  return renderAppShell({
    title: 'Auth Slideshow Manager',
    description: 'Manage pictures and captions displayed on the Sign In and Registration pages.',
    activeNavId: 'admin_slideshow',
    user: userContext,
    content: html
  });
}

