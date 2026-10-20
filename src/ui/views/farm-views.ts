import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderFarmDashboard(data: any, userContext: any): string {
  const { farm, fields = [], cropCycles = [], ownerName, metrics } = data;
  
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${renderBadge({ label: farm.farmId, tone: 'neutral' })}
            ${renderBadge({ label: farm.status, tone: farm.status === 'ACTIVE' ? 'success' : 'warning' })}
            ${renderBadge({ label: farm.verificationStatus, tone: farm.verificationStatus === 'VERIFIED' ? 'success' : 'danger' })}
          </div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">${farm.farmName}</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            Operated by ${ownerName || 'Verified Producer'} • ${(farm.operationalRelationship || farm.ownershipType || 'Owner-Operated').replace(/_/g, ' ')} • ${farm.stateProvince || 'Kaduna'}, ${farm.country || 'Nigeria'}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="openEditFarmModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('settings', { size: 14 })}
            <span>Update Farm Status</span>
          </button>
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openAddFieldModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('plus', { size: 14 })}
            <span>Add Field</span>
          </button>
        </div>
      </header>

      <div id="farm-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Total Fields',
          icon: 'grid',
          content: `<div style="font-size: 2rem; font-weight: 700;">${metrics.totalFields}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Registered parcels</div>`
        })}
        ${renderCard({
          title: 'Total Cultivated Area',
          icon: 'map',
          content: `<div style="font-size: 2rem; font-weight: 700;">${metrics.totalAreaHa.toFixed(2)} Ha</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Based on field aggregations</div>`
        })}
        ${renderCard({
          title: 'Active Crop Cycles',
          icon: 'sun',
          content: `<div style="font-size: 2rem; font-weight: 700;">${metrics.activeCrops}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Ongoing production cycles</div>`
        })}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; align-items: start;">
        ${renderCard({
          title: 'Registered Fields & Parcels',
          icon: 'list',
          content: fields.length > 0 ? 
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${fields.map((f: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;">
                  <div>
                    <div style="font-weight: 600;">${f.fieldName}</div>
                    <div style="font-size: 0.875rem; color: var(--mx-text-muted);">${f.calculatedAreaHa.toFixed(2)} Ha • Soil: ${f.soilType || 'LOAM'} • ${f.irrigationType || 'RAINFED'}</div>
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    ${renderBadge({ label: f.verificationStatus, tone: f.verificationStatus === 'VERIFIED' ? 'success' : 'neutral' })}
                    <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openAddCycleModal('${f.fieldId}', '${f.fieldName}', ${f.calculatedAreaHa})" style="display: inline-flex; align-items: center; gap: 0.25rem;">
                      ${renderIcon('plus', { size: 12 })}
                      <span>Crop Cycle</span>
                    </button>
                  </div>
                </li>
              `).join('')}
            </ul>` : 
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No fields registered yet. Click "+ Add Field" above to register a parcel.</div>`
        })}

        ${renderCard({
          title: 'Crop Production Cycles',
          icon: 'sun',
          content: cropCycles.length > 0 ?
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${cropCycles.map((c: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 600;">${c.cropCode} — ${c.seasonCode}</div>
                    <div style="font-size: 0.85rem; color: var(--mx-text-muted);">Cultivated: ${Number(c.cultivatedAreaHa).toFixed(2)} Ha • Expected: ${Number(c.expectedProductionMt || 0).toFixed(2)} MT</div>
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    ${renderBadge({ label: c.status, tone: c.status === 'COMPLETED' ? 'success' : 'info' })}
                    <a href="/production/${c.cropCycleId}" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.25rem;">
                      ${renderIcon('leaf', { size: 12 })}
                      <span>Manage Production &rarr;</span>
                    </a>
                  </div>
                </li>
              `).join('')}
            </ul>` :
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No crop cycles started yet. Click "+ Crop Cycle" on a field to start a season.</div>`
        })}
      </div>
    </div>

    <!-- Edit Farm Status Modal -->
    <div id="edit-farm-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Update Farm Status & Verification</h3>
        <form onsubmit="submitEditFarm(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Operational Status</label>
            <select id="ef-status" class="mx-input" style="width: 100%;">
              <option value="ACTIVE" ${farm.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
              <option value="PENDING_VERIFICATION" ${farm.status === 'PENDING_VERIFICATION' ? 'selected' : ''}>PENDING_VERIFICATION</option>
              <option value="INACTIVE" ${farm.status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Verification Status</label>
            <select id="ef-verify" class="mx-input" style="width: 100%;">
              <option value="VERIFIED" ${farm.verificationStatus === 'VERIFIED' ? 'selected' : ''}>VERIFIED</option>
              <option value="UNVERIFIED" ${farm.verificationStatus === 'UNVERIFIED' ? 'selected' : ''}>UNVERIFIED</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeEditFarmModal()">Cancel</button>
            <button type="submit" id="btn-save-farm" class="mx-btn mx-btn--primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Field Modal -->
    <div id="add-field-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Register New Field Parcel</h3>
        <form onsubmit="submitAddField(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Field Name</label>
            <input id="af-name" type="text" class="mx-input" style="width: 100%;" placeholder="North Block Parcel B" required />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Area (Hectares)</label>
              <input id="af-area" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" value="5.0" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Soil Type</label>
              <select id="af-soil" class="mx-input" style="width: 100%;">
                <option value="LOAM">Loam</option>
                <option value="SANDY_LOAM">Sandy Loam</option>
                <option value="CLAY_LOAM">Clay Loam</option>
              </select>
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Irrigation System</label>
            <select id="af-irrigation" class="mx-input" style="width: 100%;">
              <option value="RAINFED">Rainfed</option>
              <option value="DRIP">Drip Irrigation</option>
              <option value="SPRINKLER">Sprinkler / Center Pivot</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeAddFieldModal()">Cancel</button>
            <button type="submit" id="btn-save-field" class="mx-btn mx-btn--primary">Register Field</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Add Crop Cycle Modal -->
    <div id="add-cycle-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Start Crop Production Cycle</h3>
        <form onsubmit="submitAddCycle(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <input type="hidden" id="ac-field-id" />
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Commodity / Crop Code</label>
              <select id="ac-crop" class="mx-input" style="width: 100%;" required>
                <option value="MZ_01">Yellow Maize (MZ_01)</option>
                <option value="WH_MZ_01">White Maize (WH_MZ_01)</option>
                <option value="SY_01">Soybean (SY_01)</option>
                <option value="RC_01">Paddy Rice (RC_01)</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Season Code</label>
              <input id="ac-season" type="text" class="mx-input" style="width: 100%;" value="2026_WET" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Cultivated Area (Ha)</label>
              <input id="ac-area" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Expected Yield (MT/Ha)</label>
              <input id="ac-yield" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" value="4.2" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeAddCycleModal()">Cancel</button>
            <button type="submit" id="btn-save-cycle" class="mx-btn mx-btn--primary">Create Crop Cycle</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showFarmBanner(msg, isError) {
        var el = document.getElementById('farm-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openEditFarmModal() { document.getElementById('edit-farm-modal').style.display = 'flex'; }
      function closeEditFarmModal() { document.getElementById('edit-farm-modal').style.display = 'none'; }
      function openAddFieldModal() { document.getElementById('add-field-modal').style.display = 'flex'; }
      function closeAddFieldModal() { document.getElementById('add-field-modal').style.display = 'none'; }
      function openAddCycleModal(fieldId, fieldName, areaHa) {
        document.getElementById('ac-field-id').value = fieldId;
        document.getElementById('ac-area').value = areaHa || 5;
        document.getElementById('add-cycle-modal').style.display = 'flex';
      }
      function closeAddCycleModal() { document.getElementById('add-cycle-modal').style.display = 'none'; }

      async function submitEditFarm(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-farm');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/farms/${farm.farmId}/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: document.getElementById('ef-status').value,
              verificationStatus: document.getElementById('ef-verify').value
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update farm');
          closeEditFarmModal();
          showFarmBanner('Farm status updated to ' + payload.status + ' (' + payload.verificationStatus + '). Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showFarmBanner(err.message || 'Update failed.', true);
          btn.disabled = false;
        }
      }

      async function submitAddField(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-field');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/farms/${farm.farmId}/fields', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fieldName: document.getElementById('af-name').value.trim(),
              calculatedAreaHa: parseFloat(document.getElementById('af-area').value),
              soilType: document.getElementById('af-soil').value,
              irrigationType: document.getElementById('af-irrigation').value
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to register field');
          closeAddFieldModal();
          showFarmBanner('Field ' + payload.fieldName + ' (' + payload.calculatedAreaHa + ' Ha) registered! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showFarmBanner(err.message || 'Failed to register field.', true);
          btn.disabled = false;
        }
      }

      async function submitAddCycle(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-cycle');
        var fieldId = document.getElementById('ac-field-id').value;
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/fields/' + encodeURIComponent(fieldId) + '/crop-cycles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cropCode: document.getElementById('ac-crop').value,
              seasonCode: document.getElementById('ac-season').value.trim(),
              cultivatedAreaHa: parseFloat(document.getElementById('ac-area').value),
              expectedYieldMtPerHa: parseFloat(document.getElementById('ac-yield').value)
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to create crop cycle');
          closeAddCycleModal();
          showFarmBanner('Crop cycle ' + payload.cropCycleId + ' created! Redirecting to Production Dashboard...', false);
          setTimeout(function() { window.location.href = '/production/' + payload.cropCycleId; }, 600);
        } catch (err) {
          showFarmBanner(err.message || 'Failed to create crop cycle.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: farm.farmName,
    description: 'Farm & Land Management Profile',
    activeNavId: 'farms', 
    user: userContext,
    content
  });
}

