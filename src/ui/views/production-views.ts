import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderProductionDashboard(data: any, userContext: any): string {
  const { farm, field, cycle, activities, harvests, metrics } = data;
  
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${renderBadge({ label: cycle.cropCode || cycle.commodityCode || 'SOYBEANS', tone: 'neutral' })}
            ${renderBadge({ label: cycle.status, tone: cycle.status === 'COMPLETED' ? 'success' : 'info' })}
          </div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Production: ${field?.fieldName || 'Cultivation Parcel'}</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            <a href="/farms/${farm?.farmId || 'frm_01'}" style="color: var(--mx-brand-primary); text-decoration: none;">${farm?.farmName || 'Primary Farm'}</a> • Season: ${cycle.seasonCode || cycle.seasonName || '2026 Wet Season'} • Area: ${Number(cycle.cultivatedAreaHa ?? cycle.plantedAreaHa ?? 0).toFixed(2)} Ha
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="openLogActivityModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('plus', { size: 14 })}
            <span>Log Activity</span>
          </button>
          <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openRecordHarvestModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('leaf', { size: 14 })}
            <span>Record Harvest</span>
          </button>
        </div>
      </header>

      <div id="prod-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Expected Production',
          icon: 'target',
          content: `<div style="font-size: 1.75rem; font-weight: 700;">${Number(metrics?.expectedProductionMt ?? 0).toFixed(2)} MT</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Based on expected yield</div>`
        })}
        ${renderCard({
          title: 'Actual Production',
          icon: 'check',
          content: `<div style="font-size: 1.75rem; font-weight: 700; color: var(--mx-success-600);">${Number(metrics?.actualProductionMt ?? 0).toFixed(2)} MT</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Verified harvest</div>`
        })}
        ${renderCard({
          title: 'Achievement Rate',
          icon: 'activity',
          content: `<div style="font-size: 1.75rem; font-weight: 700;">${Number(metrics?.achievementPct ?? 0).toFixed(1)}%</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Actual vs Expected</div>`
        })}
        ${renderCard({
          title: 'Variance',
          icon: 'trending-up',
          content: `<div style="font-size: 1.75rem; font-weight: 700; color: ${(metrics?.varianceMt ?? 0) >= 0 ? 'var(--mx-success-600)' : 'var(--mx-danger-600)'};">${(metrics?.varianceMt ?? 0) > 0 ? '+' : ''}${Number(metrics?.varianceMt ?? 0).toFixed(2)} MT</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Production gap</div>`
        })}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
        ${renderCard({
          title: 'Recent Agronomic Activities',
          icon: 'list',
          content: activities.length > 0 ? 
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${activities.slice(0, 8).map((a: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 600;">${a.activityType.replace('_', ' ')}</div>
                    <div style="font-size: 0.875rem; color: var(--mx-text-muted);">${new Date(a.activityDate).toLocaleDateString()}${a.observations ? ' • ' + a.observations : ''}</div>
                  </div>
                  ${a.inputsUsed?.length ? renderBadge({ label: `${a.inputsUsed.length} Inputs`, tone: 'info' }) : renderBadge({ label: 'Logged', tone: 'neutral' })}
                </li>
              `).join('')}
            </ul>` : 
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No agronomic activities logged yet. Click "+ Log Activity" to record planting, fertilizer, or weeding.</div>`
        })}
        
        ${renderCard({
          title: 'Harvest Records',
          icon: 'truck',
          content: harvests.length > 0 ? 
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${harvests.map((h: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 600;">${Number(h.recordedNetWeightKg).toLocaleString()} kg (${(Number(h.recordedNetWeightKg) / 1000).toFixed(2)} MT)</div>
                    <div style="font-size: 0.875rem; color: var(--mx-text-muted);">${new Date(h.harvestDate).toLocaleDateString()} • Grade: ${h.qualityGrade || 'GRADE_1'}</div>
                  </div>
                  ${renderBadge({ label: h.verificationStatus, tone: h.verificationStatus === 'VERIFIED' ? 'success' : 'neutral' })}
                </li>
              `).join('')}
            </ul>` : 
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No harvest records yet. Click "+ Record Harvest" to log output weight.</div>`
        })}
      </div>
    </div>

    <!-- Log Activity Modal -->
    <div id="log-activity-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Log Agronomic Activity</h3>
        <form onsubmit="submitLogActivity(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Activity Type</label>
            <select id="la-type" class="mx-input" style="width: 100%;" required>
              <option value="LAND_PREPARATION">Land Preparation</option>
              <option value="PLANTING">Planting / Sowing</option>
              <option value="FERTILIZER_APPLICATION">Fertilizer Application</option>
              <option value="PEST_CONTROL">Pest & Weed Control</option>
              <option value="IRRIGATION">Irrigation</option>
              <option value="HARVESTING">Harvesting</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Activity Date</label>
              <input id="la-date" type="date" class="mx-input" style="width: 100%;" value="${new Date().toISOString().split('T')[0]}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Cost Incurred (₦)</label>
              <input id="la-cost" type="number" min="0" step="500" class="mx-input" style="width: 100%;" value="25000" />
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Field Observations / Notes</label>
            <input id="la-notes" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Applied 4 bags NPK 15-15-15 per hectare" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeLogActivityModal()">Cancel</button>
            <button type="submit" id="btn-save-activity" class="mx-btn mx-btn--primary">Save Activity</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Record Harvest Modal -->
    <div id="record-harvest-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Record Harvest Event</h3>
        <form onsubmit="submitRecordHarvest(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Harvest Date</label>
              <input id="rh-date" type="date" class="mx-input" style="width: 100%;" value="${new Date().toISOString().split('T')[0]}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Net Weight (Kg)</label>
              <input id="rh-weight" type="number" min="1" step="10" class="mx-input" style="width: 100%;" placeholder="5000" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Moisture (%)</label>
              <input id="rh-moisture" type="number" min="5" max="35" step="0.1" class="mx-input" style="width: 100%;" value="12.5" />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Quality Grade</label>
              <select id="rh-grade" class="mx-input" style="width: 100%;">
                <option value="GRADE_1">GRADE_1 (Premium)</option>
                <option value="GRADE_2">GRADE_2 (Standard)</option>
                <option value="GRADE_3">GRADE_3 (Commercial)</option>
              </select>
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeRecordHarvestModal()">Cancel</button>
            <button type="submit" id="btn-save-harvest" class="mx-btn mx-btn--primary">Record Harvest</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showProdBanner(msg, isError) {
        var el = document.getElementById('prod-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openLogActivityModal() { document.getElementById('log-activity-modal').style.display = 'flex'; }
      function closeLogActivityModal() { document.getElementById('log-activity-modal').style.display = 'none'; }
      function openRecordHarvestModal() { document.getElementById('record-harvest-modal').style.display = 'flex'; }
      function closeRecordHarvestModal() { document.getElementById('record-harvest-modal').style.display = 'none'; }

      async function submitLogActivity(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-activity');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/crop-cycles/${cycle.cropCycleId}/activities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              activityType: document.getElementById('la-type').value,
              activityDate: document.getElementById('la-date').value,
              costIncurred: parseFloat(document.getElementById('la-cost').value) || 0,
              observations: document.getElementById('la-notes').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to log activity');
          closeLogActivityModal();
          showProdBanner('Agronomic activity (' + payload.activityType + ') recorded! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showProdBanner(err.message || 'Failed to log activity.', true);
          btn.disabled = false;
        }
      }

      async function submitRecordHarvest(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-harvest');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/crop-cycles/${cycle.cropCycleId}/harvests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              harvestDate: document.getElementById('rh-date').value,
              recordedNetWeightKg: parseFloat(document.getElementById('rh-weight').value),
              fieldMoisturePct: parseFloat(document.getElementById('rh-moisture').value) || 12.5,
              qualityGrade: document.getElementById('rh-grade').value
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to record harvest');
          closeRecordHarvestModal();
          showProdBanner('Harvest of ' + payload.recordedNetWeightKg + ' kg recorded and cycle yield updated! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showProdBanner(err.message || 'Failed to record harvest.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: `Production: ${cycle.cropCode || cycle.commodityCode || 'Crop Cycles & Yields'}`,
    description: 'Crop cycle planning, agronomic field activities, and harvest yield tracking.',
    activeNavId: 'production', 
    user: userContext,
    content
  });
}

