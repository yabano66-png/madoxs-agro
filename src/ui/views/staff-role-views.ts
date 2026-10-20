import { escapeHtml } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';
import type { StaffRoleDetails } from '../../types/auth-profile-dashboard.ts';

export function renderStaffRolePanel(staffInfo: StaffRoleDetails, data: any, userContext: any): string {
  let roleSpecificDutiesHtml = '';

  switch (staffInfo.roleCode) {
    case 'FIELD_OFFICER':
      roleSpecificDutiesHtml = renderFieldOfficerDuties(staffInfo, data);
      break;
    case 'WAREHOUSEMAN':
    case 'WAREHOUSE_OPERATOR':
      roleSpecificDutiesHtml = renderWarehouseDuties(staffInfo, data);
      break;
    case 'QUALITY_INSPECTOR':
      roleSpecificDutiesHtml = renderQualityInspectorDuties(staffInfo, data);
      break;
    case 'TRANSPORTER':
      roleSpecificDutiesHtml = renderLogisticsDuties(staffInfo, data);
      break;
    case 'FINANCIER':
      roleSpecificDutiesHtml = renderFinanceOfficerDuties(staffInfo, data);
      break;
    case 'CUSTOMER_CARE':
      roleSpecificDutiesHtml = renderCustomerSupportDuties(staffInfo, data);
      break;
    default:
      roleSpecificDutiesHtml = renderGenericStaffDuties(staffInfo, data);
      break;
  }

  return `
    <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
      <div>
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 800; letter-spacing: -0.02em;">
            Staff Role &rarr; ${escapeHtml(staffInfo.title)}
          </h2>
          <span class="mx-badge mx-badge--success" style="font-weight: 700; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.05em;">
            ${escapeHtml(staffInfo.status)}
          </span>
        </div>
        <p style="margin: 0; color: var(--mx-text-muted); font-size: 0.95rem;">
          Official Staff Assignment &bull; ${escapeHtml(staffInfo.department)} &bull; Super Admin Authorized Access
        </p>
      </div>
      <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
        <span style="font-size: 0.82rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">Staff ID: <strong>${escapeHtml(staffInfo.staffId)}</strong></span>
      </div>
    </header>

    <div id="staff-action-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500; font-size: 0.9rem;"></div>

    <!-- Staff Assignment Metadata Card -->
    <div style="background: var(--mx-surface); border: 1.5px solid rgba(21, 150, 106, 0.28); border-radius: var(--mx-radius-lg); padding: 1.35rem 1.6rem; box-shadow: var(--mx-shadow-sm);">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; padding-bottom: 0.85rem; border-bottom: 1px solid var(--mx-border);">
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <div style="background: var(--mx-brand-accent-light, #e8f5e9); color: var(--mx-brand-accent, #15966a); width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderIcon(staffInfo.icon as any, { size: 20 })}
          </div>
          <div>
            <div style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--mx-text-muted); letter-spacing: 0.05em;">Staff Assignment Credentials</div>
            <strong style="font-size: 1.1rem; color: var(--mx-text-heading);">${escapeHtml(staffInfo.fullName)}</strong>
          </div>
        </div>
        <div>
          <span class="mx-badge mx-badge--success" style="font-weight: 700; padding: 0.35rem 0.75rem;">Verified Staff Account</span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.15rem;">
        <div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Staff ID</div>
          <div style="font-family: var(--mx-font-mono); font-weight: 700; color: var(--mx-text-heading); font-size: 0.95rem; margin-top: 0.2rem;">
            ${escapeHtml(staffInfo.staffId)}
          </div>
        </div>
        <div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Assigned Role</div>
          <div style="font-weight: 700; color: var(--mx-brand-primary); font-size: 0.95rem; margin-top: 0.2rem;">
            ${escapeHtml(staffInfo.title)}
          </div>
        </div>
        <div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Department / Operating Scope</div>
          <div style="font-weight: 600; color: var(--mx-text-heading); font-size: 0.95rem; margin-top: 0.2rem;">
            ${escapeHtml(staffInfo.department)}
          </div>
        </div>
        <div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Assignment Status</div>
          <div style="margin-top: 0.2rem; display: flex; align-items: center; gap: 0.35rem;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10B981;"></span>
            <span style="font-weight: 700; color: #065F46; font-size: 0.92rem;">${escapeHtml(staffInfo.status)}</span>
          </div>
        </div>
        <div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Date Assigned</div>
          <div style="font-size: 0.9rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">
            ${new Date(staffInfo.assignedAt || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Role Overview / Duties Summary -->
    <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.15rem 1.35rem; display: flex; align-items: flex-start; gap: 0.85rem;">
      <div style="color: var(--mx-brand-accent); flex-shrink: 0; margin-top: 0.15rem;">
        ${renderIcon('info', { size: 20 })}
      </div>
      <div>
        <strong style="color: var(--mx-text-heading); font-size: 0.95rem; display: block; margin-bottom: 0.25rem;">
          Role Responsibilities &amp; Operating Mandate
        </strong>
        <div style="color: var(--mx-text-secondary); font-size: 0.875rem; line-height: 1.55;">
          ${escapeHtml(staffInfo.description)}
        </div>
      </div>
    </div>

    <!-- Role-Specific Action Panels & Duty Modules -->
    ${roleSpecificDutiesHtml}
  `;
}

// =========================================================================
// 1. FIELD OFFICER DUTIES
// =========================================================================
function renderFieldOfficerDuties(staffInfo: StaffRoleDetails, data: any): string {
  const visits = data?.fieldVisits || [
    { visitId: 'vis_fo_01', visitPurpose: 'ROUTINE_MONITORING', scheduledDate: '2026-10-20', farmId: 'frm_zaria_04', status: 'SCHEDULED', cluster: 'Kaduna Maize Belt' },
    { visitId: 'vis_fo_02', visitPurpose: 'FARM_VERIFICATION', scheduledDate: '2026-10-22', farmId: 'frm_kano_11', status: 'SCHEDULED', cluster: 'Kano Rice Paddies' },
    { visitId: 'vis_fo_03', visitPurpose: 'PRE_HARVEST_ASSESSMENT', scheduledDate: '2026-10-25', farmId: 'frm_kad_02', status: 'PENDING', cluster: 'Zaria Soya Hub' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Assigned Clusters', value: '3 Hubs', icon: 'map-pin' })}
        ${renderCard({ title: 'Scheduled Visits', value: visits.length.toString(), icon: 'calendar' })}
        ${renderCard({ title: 'Verified Farmers', value: '142 Farmers', icon: 'users' })}
        ${renderCard({ title: 'Pending Submissions', value: '4 Logs', icon: 'clipboard' })}
      </div>

      <!-- Operational Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Field Operations Quick Actions</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Initiate field visits, verify farm boundaries, and submit agronomic logs</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openStaffVisitModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('calendar', { size: 14 })}
            <span>+ Schedule Farm Visit</span>
          </button>
          <a href="/farms" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('map', { size: 14 })}
            <span>Farm Registry &rarr;</span>
          </a>
          <a href="/field-operations" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('activity', { size: 14 })}
            <span>Operations Console &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Scheduled Field Visits Table -->
      ${renderCard({
        title: 'Active & Scheduled Farm Inspections',
        icon: 'calendar',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Visit ID</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Purpose</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Farm / Cluster</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Scheduled Date</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${visits.map((v: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 600;">${escapeHtml(v.visitId)}</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 500;">${escapeHtml(v.visitPurpose.replace(/_/g, ' '))}</td>
                    <td style="padding: 0.75rem 1rem; color: var(--mx-text-secondary);">${escapeHtml(v.cluster || v.farmId || 'Cluster Zone A')}</td>
                    <td style="padding: 0.75rem 1rem;">${escapeHtml(v.scheduledDate || 'Immediate')}</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: v.status, tone: v.status === 'COMPLETED' ? 'success' : 'info' })}
                    </td>
                    <td style="padding: 0.75rem 1rem; text-align: right;">
                      <a href="/visits/${v.visitId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; font-size: 0.78rem;">
                        View Visit &rarr;
                      </a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>

    <!-- Modal: Schedule Field Visit -->
    <div id="staff-visit-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: var(--mx-shadow-lg);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Schedule Field Visit</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffVisitModal()">Cancel</button>
        </div>
        <form onsubmit="submitStaffVisit(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="sv-purpose" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Visit Purpose</label>
            <select id="sv-purpose" class="mx-input" style="width: 100%;" required>
              <option value="ROUTINE_MONITORING">Routine Agronomic Monitoring</option>
              <option value="FARM_VERIFICATION">Farm &amp; Boundary Verification</option>
              <option value="PRE_HARVEST_ASSESSMENT">Pre-Harvest Yield Assessment</option>
              <option value="INCIDENT_INVESTIGATION">Pest / Incident Investigation</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="sv-farm" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Target Farm ID</label>
              <input id="sv-farm" type="text" class="mx-input" style="width: 100%;" placeholder="frm_001" required />
            </div>
            <div>
              <label for="sv-date" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Date</label>
              <input id="sv-date" type="date" class="mx-input" style="width: 100%;" value="${new Date().toISOString().split('T')[0]}" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffVisitModal()">Cancel</button>
            <button type="submit" id="btn-save-staff-visit" class="mx-btn mx-btn-primary">Schedule Visit</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// =========================================================================
// 2. WAREHOUSE MANAGER DUTIES
// =========================================================================
function renderWarehouseDuties(staffInfo: StaffRoleDetails, data: any): string {
  const bins = data?.storageBins || [
    { binId: 'SILO-01', commodity: 'Yellow Maize', netWeightMt: 850, capacityMt: 1500, moisture: 12.8, status: 'OPTIMAL' },
    { binId: 'SILO-02', commodity: 'Paddy Rice', netWeightMt: 1200, capacityMt: 2000, moisture: 13.5, status: 'OPTIMAL' },
    { binId: 'BAY-A3', commodity: 'Soybean', netWeightMt: 300, capacityMt: 500, moisture: 11.2, status: 'VENTILATING' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Total Silo Capacity', value: '4,000 MT', icon: 'archive' })}
        ${renderCard({ title: 'Current Stored Stock', value: '2,350 MT', icon: 'package' })}
        ${renderCard({ title: 'Intake Queue Today', value: '3 Lots', icon: 'arrow-down-circle' })}
        ${renderCard({ title: 'Active eWHR Receipts', value: '28 Issued', icon: 'file-text' })}
      </div>

      <!-- Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Warehouse Operations Actions</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Record commodity intake weighment, generate receipts, and release stock dispatches</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openStaffIntakeModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('plus', { size: 14 })}
            <span>+ Record Commodity Intake</span>
          </button>
          <a href="/inventory" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('database', { size: 14 })}
            <span>Inventory Register &rarr;</span>
          </a>
          <a href="/warehouses" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('home', { size: 14 })}
            <span>Warehouse Console &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Storage Bins & Silos Table -->
      ${renderCard({
        title: 'Silo & Storage Bay Inventory Levels',
        icon: 'database',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Bin / Silo</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Commodity</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Current Weight</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Capacity</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Moisture %</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${bins.map((b: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${escapeHtml(b.binId)}</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(b.commodity)}</td>
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${b.netWeightMt} MT</td>
                    <td style="padding: 0.75rem 1rem; color: var(--mx-text-muted);">${b.capacityMt} MT (${Math.round((b.netWeightMt / b.capacityMt) * 100)}%)</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600; color: #047857;">${b.moisture}%</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: b.status, tone: b.status === 'OPTIMAL' ? 'success' : 'warning' })}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>

    <!-- Modal: Record Commodity Intake -->
    <div id="staff-intake-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: var(--mx-shadow-lg);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Record Commodity Intake &amp; Weighment</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffIntakeModal()">Cancel</button>
        </div>
        <form onsubmit="submitStaffIntake(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="si-commodity" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Commodity</label>
            <select id="si-commodity" class="mx-input" style="width: 100%;" required>
              <option value="MAIZE_YELLOW">Yellow Maize (Grain)</option>
              <option value="RICE_PADDY">Paddy Rice</option>
              <option value="SOYBEANS">Soybeans</option>
              <option value="SORGHUM_WHITE">White Sorghum</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="si-weight" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Gross Weight (MT)</label>
              <input id="si-weight" type="number" step="0.1" min="1" class="mx-input" style="width: 100%;" placeholder="30.0" required />
            </div>
            <div>
              <label for="si-moisture" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Moisture Content (%)</label>
              <input id="si-moisture" type="number" step="0.1" min="5" max="30" class="mx-input" style="width: 100%;" value="12.5" required />
            </div>
          </div>
          <div>
            <label for="si-bin" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Destination Silo / Bay</label>
            <input id="si-bin" type="text" class="mx-input" style="width: 100%;" value="SILO-01" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffIntakeModal()">Cancel</button>
            <button type="submit" id="btn-save-staff-intake" class="mx-btn mx-btn-primary">Record Intake</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// =========================================================================
// 3. QUALITY INSPECTOR DUTIES
// =========================================================================
function renderQualityInspectorDuties(staffInfo: StaffRoleDetails, data: any): string {
  const tests = data?.qualityInspections || [
    { sampleId: 'SMP-2026-081', commodity: 'Yellow Maize', lotRef: 'LOT-MZ-89', moisture: 12.4, foreignMatter: 1.1, grade: 'GRADE_1', status: 'CERTIFIED' },
    { sampleId: 'SMP-2026-082', commodity: 'Paddy Rice', lotRef: 'LOT-RC-44', moisture: 13.8, foreignMatter: 2.4, grade: 'GRADE_2', status: 'CERTIFIED' },
    { sampleId: 'SMP-2026-083', commodity: 'Soybeans', lotRef: 'LOT-SB-19', moisture: 15.2, foreignMatter: 3.5, grade: 'PENDING', status: 'IN_TESTING' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Pending Tests', value: '3 In Queue', icon: 'clock' })}
        ${renderCard({ title: 'Grade 1 Certified', value: '42 Batches', icon: 'check-circle' })}
        ${renderCard({ title: 'Grade 2 Approved', value: '18 Batches', icon: 'award' })}
        ${renderCard({ title: 'Rejection Rate', value: '1.2%', icon: 'alert-triangle' })}
      </div>

      <!-- Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Quality Assurance Testing Console</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Perform laboratory sample testing, grading classification, and certificate issuance</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openStaffQualityModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('check', { size: 14 })}
            <span>+ Record Quality Test</span>
          </button>
          <a href="/quality-inspections" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('shield', { size: 14 })}
            <span>Quality Inspection Lab &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Quality Testing Register Table -->
      ${renderCard({
        title: 'Laboratory Testing Queue & Certifications',
        icon: 'award',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Sample Ref</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Commodity Lot</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Moisture %</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Impurities %</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Assigned Grade</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${tests.map((t: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${escapeHtml(t.sampleId)}</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(t.commodity)} <span style="font-size:0.75rem; color:var(--mx-text-muted);">(${escapeHtml(t.lotRef)})</span></td>
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 600;">${t.moisture}%</td>
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono);">${t.foreignMatter}%</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: t.grade, tone: t.grade === 'GRADE_1' ? 'success' : (t.grade === 'GRADE_2' ? 'info' : 'warning') })}
                    </td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: t.status, tone: t.status === 'CERTIFIED' ? 'success' : 'neutral' })}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>

    <!-- Modal: Record Quality Test -->
    <div id="staff-quality-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: var(--mx-shadow-lg);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Record Quality Inspection Test</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffQualityModal()">Cancel</button>
        </div>
        <form onsubmit="submitStaffQuality(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="sq-lot" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Lot Reference</label>
            <input id="sq-lot" type="text" class="mx-input" style="width: 100%;" placeholder="LOT-MZ-99" required />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="sq-moisture" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Moisture Content (%)</label>
              <input id="sq-moisture" type="number" step="0.1" min="5" max="35" class="mx-input" style="width: 100%;" value="12.0" required />
            </div>
            <div>
              <label for="sq-foreign" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Foreign Matter (%)</label>
              <input id="sq-foreign" type="number" step="0.1" min="0" max="20" class="mx-input" style="width: 100%;" value="1.0" required />
            </div>
          </div>
          <div>
            <label for="sq-grade" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Grading Decision</label>
            <select id="sq-grade" class="mx-input" style="width: 100%;" required>
              <option value="GRADE_1">Grade 1 (Premium Export Quality)</option>
              <option value="GRADE_2">Grade 2 (Standard Commercial Quality)</option>
              <option value="REJECTED">Reject / Non-Compliant</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffQualityModal()">Cancel</button>
            <button type="submit" id="btn-save-staff-quality" class="mx-btn mx-btn-primary">Certify Batch</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// =========================================================================
// 4. LOGISTICS / TRANSPORTER DUTIES
// =========================================================================
function renderLogisticsDuties(staffInfo: StaffRoleDetails, data: any): string {
  const shipments = data?.shipments || [
    { waybillId: 'WB-2026-501', orderRef: 'ORD-7721', origin: 'Zaria Central Silo', destination: 'Lagos Milling Depot', cargo: 'Yellow Maize (32 MT)', driver: 'Ibrahim Danladi', status: 'IN_TRANSIT' },
    { waybillId: 'WB-2026-502', orderRef: 'ORD-7725', origin: 'Kano Rice Mill', destination: 'Abuja Distribution Hub', cargo: 'Parboiled Rice (28 MT)', driver: 'Aliyu Bello', status: 'IN_TRANSIT' },
    { waybillId: 'WB-2026-503', orderRef: 'ORD-7730', origin: 'Kaduna Storage Bay', destination: 'Ibadan Processing Hub', cargo: 'Soybeans (30 MT)', driver: 'Emeka Eze', status: 'SCHEDULED' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Active In-Transit', value: '4 Shipments', icon: 'truck' })}
        ${renderCard({ title: 'Pending Waybills', value: '2 Queued', icon: 'file-text' })}
        ${renderCard({ title: 'Delivered Today', value: '8 Waybills', icon: 'check-circle' })}
        ${renderCard({ title: 'Fleet Readiness', value: '94% Online', icon: 'activity' })}
      </div>

      <!-- Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Logistics &amp; Transport Dispatch Console</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Track freight shipments, confirm cargo pickups, and upload Proof of Delivery (POD)</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openStaffPodModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('check', { size: 14 })}
            <span>Confirm Proof of Delivery</span>
          </button>
          <a href="/logistics" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('navigation', { size: 14 })}
            <span>Logistics Control Center &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Waybills & Shipments Table -->
      ${renderCard({
        title: 'Active Freight Shipments & Waybill Queue',
        icon: 'truck',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Waybill #</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Order Ref</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Route (Origin &rarr; Dest)</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Cargo MT</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Driver</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${shipments.map((s: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${escapeHtml(s.waybillId)}</td>
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono);">${escapeHtml(s.orderRef)}</td>
                    <td style="padding: 0.75rem 1rem; font-size: 0.825rem;">${escapeHtml(s.origin)} &rarr; <strong>${escapeHtml(s.destination)}</strong></td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(s.cargo)}</td>
                    <td style="padding: 0.75rem 1rem; color: var(--mx-text-secondary);">${escapeHtml(s.driver)}</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: s.status, tone: s.status === 'DELIVERED' ? 'success' : (s.status === 'IN_TRANSIT' ? 'info' : 'warning') })}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>

    <!-- Modal: Submit Proof of Delivery -->
    <div id="staff-pod-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: var(--mx-shadow-lg);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Confirm Proof of Delivery (POD)</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffPodModal()">Cancel</button>
        </div>
        <form onsubmit="submitStaffPod(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="spod-waybill" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Waybill Number</label>
            <input id="spod-waybill" type="text" class="mx-input" style="width: 100%;" value="WB-2026-501" required />
          </div>
          <div>
            <label for="spod-recipient" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Receiving Officer Name</label>
            <input id="spod-recipient" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Babatunde Johnson" required />
          </div>
          <div>
            <label for="spod-condition" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Cargo Condition</label>
            <select id="spod-condition" class="mx-input" style="width: 100%;" required>
              <option value="INTACT">Seals Intact &amp; Full Weight Verified</option>
              <option value="PARTIAL_SHORTAGE">Minor Shortage Observed</option>
              <option value="DAMAGED">Packaging Damaged / Disputed</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffPodModal()">Cancel</button>
            <button type="submit" id="btn-save-staff-pod" class="mx-btn mx-btn-primary">Confirm Delivery</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// =========================================================================
// 5. FINANCE OFFICER DUTIES
// =========================================================================
function renderFinanceOfficerDuties(staffInfo: StaffRoleDetails, data: any): string {
  const settlements = data?.settlements || [
    { ref: 'SET-2026-901', payee: 'Zaria Maize Farmers Co-op', amount: 14500000, channel: 'NIP Instant Bank Transfer', escrowMatch: 'VERIFIED', status: 'PENDING_CLEARANCE' },
    { ref: 'SET-2026-902', payee: 'Arewa Grain Aggregators Ltd', amount: 8200000, channel: 'Platform Wallet Credit', escrowMatch: 'VERIFIED', status: 'PENDING_CLEARANCE' },
    { ref: 'SET-2026-903', payee: 'Swift Haulage Logistics', amount: 1250000, channel: 'NIP Instant Bank Transfer', escrowMatch: 'VERIFIED', status: 'CLEARED' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Pending Clearance', value: '₦22,700,000', icon: 'clock' })}
        ${renderCard({ title: 'Escrow Reserves', value: '₦58,400,000', icon: 'shield' })}
        ${renderCard({ title: 'Cleared Today', value: '14 Settlements', icon: 'check-circle' })}
        ${renderCard({ title: 'Platform Fees MTD', value: '₦3,850,000', icon: 'trending-up' })}
      </div>

      <!-- Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Treasury &amp; Settlement Operations</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Audit escrow balances, release vendor disbursements, and reconcile platform revenue</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="clearTopSettlementBatch()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('check', { size: 14 })}
            <span>Authorize Payout Clearance</span>
          </button>
          <a href="/finance" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('dollar-sign', { size: 14 })}
            <span>Finance Panel &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Settlement Clearance Queue -->
      ${renderCard({
        title: 'Settlement & Escrow Payout Clearance Queue',
        icon: 'dollar-sign',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Clearance Ref</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Beneficiary Payee</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Amount (₦)</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Channel</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Escrow Match</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${settlements.map((s: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${escapeHtml(s.ref)}</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(s.payee)}</td>
                    <td style="padding: 0.75rem 1rem; text-align: right; font-family: var(--mx-font-mono); font-weight: 800; color: var(--mx-text-heading);">
                      ₦${Number(s.amount).toLocaleString()}
                    </td>
                    <td style="padding: 0.75rem 1rem; color: var(--mx-text-secondary); font-size: 0.825rem;">${escapeHtml(s.channel)}</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: s.escrowMatch, tone: s.escrowMatch === 'VERIFIED' ? 'success' : 'warning' })}
                    </td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: s.status, tone: s.status === 'CLEARED' ? 'success' : 'warning' })}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>
  `;
}

// =========================================================================
// 6. CUSTOMER SUPPORT DUTIES
// =========================================================================
function renderCustomerSupportDuties(staffInfo: StaffRoleDetails, data: any): string {
  const tickets = data?.supportTickets || [
    { ticketId: 'TCK-2026-104', customer: 'Tunde Bakare', category: 'ORDER_DELIVERY', subject: 'Inquiry regarding transit ETA for Zaria Maize', priority: 'MEDIUM', status: 'IN_PROGRESS' },
    { ticketId: 'TCK-2026-105', customer: 'Grace Adeyemi', category: 'WALLET_PAYOUT', subject: 'Assistance with settlement payout account confirmation', priority: 'HIGH', status: 'OPEN' },
    { ticketId: 'TCK-2026-102', customer: 'Musa Garba', category: 'ACCOUNT_KYC', subject: 'BVN identity verification inquiry for sub-account', priority: 'LOW', status: 'RESOLVED' }
  ];

  return `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Metrics -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({ title: 'Open Tickets', value: '4 Tickets', icon: 'help-circle' })}
        ${renderCard({ title: 'High Priority', value: '1 Urgent', icon: 'alert-circle' })}
        ${renderCard({ title: 'Resolved Today', value: '18 Cases', icon: 'check-circle' })}
        ${renderCard({ title: 'Avg Response Time', value: '14 mins', icon: 'clock' })}
      </div>

      <!-- Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem;">
        <div>
          <strong style="color: var(--mx-text-heading); font-size: 1rem; display: block;">Customer Support Desk</strong>
          <span style="color: var(--mx-text-muted); font-size: 0.825rem;">Resolve inquiries, investigate order fulfillment disputes, and maintain user trust</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openStaffTicketModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('plus', { size: 14 })}
            <span>+ Open Support Case</span>
          </button>
          <a href="/customer-care" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('message-square', { size: 14 })}
            <span>Customer Care Console &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Support Tickets Table -->
      ${renderCard({
        title: 'Support Inquiry & Dispute Resolution Queue',
        icon: 'help-circle',
        content: `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Ticket #</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Customer</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Subject</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Priority</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Status</th>
                  <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${tickets.map((t: any) => `
                  <tr style="border-bottom: 1px solid var(--mx-border-light);">
                    <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 700;">${escapeHtml(t.ticketId)}</td>
                    <td style="padding: 0.75rem 1rem; font-weight: 600;">${escapeHtml(t.customer)}</td>
                    <td style="padding: 0.75rem 1rem; font-size: 0.85rem;">${escapeHtml(t.subject)}</td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: t.priority, tone: t.priority === 'HIGH' ? 'danger' : (t.priority === 'MEDIUM' ? 'warning' : 'neutral') })}
                    </td>
                    <td style="padding: 0.75rem 1rem;">
                      ${renderBadge({ label: t.status, tone: t.status === 'RESOLVED' ? 'success' : (t.status === 'IN_PROGRESS' ? 'info' : 'warning') })}
                    </td>
                    <td style="padding: 0.75rem 1rem; text-align: right;">
                      <a href="/customer-care" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; font-size: 0.78rem;">
                        Open Case &rarr;
                      </a>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `
      })}
    </div>

    <!-- Modal: Open Support Ticket -->
    <div id="staff-ticket-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: var(--mx-shadow-lg);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700;">Open Support Desk Case</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeStaffTicketModal()">Cancel</button>
        </div>
        <form onsubmit="submitStaffTicket(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="st-subject" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Subject</label>
            <input id="st-subject" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Order Delivery Inconsistency" required />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="st-category" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Category</label>
              <select id="st-category" class="mx-input" style="width: 100%;" required>
                <option value="GENERAL_INQUIRY">General Inquiry</option>
                <option value="ORDER_DELIVERY">Order &amp; Fulfillment</option>
                <option value="WALLET_PAYOUT">Wallet &amp; Payment</option>
                <option value="DISPUTE">Escalated Dispute</option>
              </select>
            </div>
            <div>
              <label for="st-priority" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Priority</label>
              <select id="st-priority" class="mx-input" style="width: 100%;" required>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label for="st-desc" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Case Description</label>
            <textarea id="st-desc" class="mx-input" rows="3" style="width: 100%;" placeholder="Summary of customer issue and required action..." required></textarea>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeStaffTicketModal()">Cancel</button>
            <button type="submit" id="btn-save-staff-ticket" class="mx-btn mx-btn-primary">Create Case</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

// Fallback for other staff roles
function renderGenericStaffDuties(staffInfo: StaffRoleDetails, data: any): string {
  return `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 2.5rem; text-align: center;">
      <h3 style="margin: 0 0 0.5rem 0; color: var(--mx-text-heading);">Assigned Staff Workspace</h3>
      <p style="color: var(--mx-text-muted); margin: 0 0 1.5rem 0;">
        You are authenticated with assigned staff privileges for ${escapeHtml(staffInfo.title)}.
      </p>
      <a href="/dashboard" class="mx-btn mx-btn-primary">Access Operations Center &rarr;</a>
    </div>
  `;
}
