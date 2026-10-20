import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderFieldOperationsDashboard(data: any, userContext: any): string {
  const { visit, task, observations, measurements } = data;
  
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${renderBadge({ label: visit.visitPurpose, tone: 'neutral' })}
            ${renderBadge({ label: visit.status, tone: visit.status === 'COMPLETED' ? 'success' : 'info' })}
          </div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Visit Details (${visit.visitId})</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            Officer ID: ${visit.officerId} • Scheduled: ${visit.scheduledDate || 'N/A'}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="openObservationModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('eye', { size: 14 })}
            <span>Observation</span>
          </button>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="openMeasurementModal()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('scale', { size: 14 })}
            <span>Measurement</span>
          </button>
          ${visit.status === 'SCHEDULED' ? `<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="handleVisitLifecycle('start', this)" style="display: inline-flex; align-items: center; gap: 0.35rem;">${renderIcon('check', { size: 14 })} <span>Start Visit</span></button>` : ''}
          ${visit.status === 'STARTED' ? `<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="handleVisitLifecycle('complete', this)" style="display: inline-flex; align-items: center; gap: 0.35rem;">${renderIcon('check-circle', { size: 14 })} <span>Complete Visit</span></button>` : ''}
        </div>
      </header>

      <div id="fops-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
        ${renderCard({
          title: 'Agronomic Observations',
          icon: 'eye',
          content: observations.length > 0 ? 
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${observations.map((o: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; flex-direction: column; gap: 0.25rem;">
                  <div style="display: flex; justify-content: space-between;">
                    <strong style="font-weight: 600;">${o.observationType.replace('_', ' ')}</strong>
                    ${o.severity ? renderBadge({ label: o.severity, tone: o.severity === 'CRITICAL' || o.severity === 'HIGH' ? 'danger' : 'warning' }) : ''}
                  </div>
                  <div style="font-size: 0.875rem; color: var(--mx-text-muted);">${o.description}</div>
                </li>
              `).join('')}
            </ul>` : 
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No observations recorded yet. Click "+ Observation" above to log field findings.</div>`
        })}

        ${renderCard({
          title: 'Field Measurements',
          icon: 'bar-chart-2',
          content: measurements.length > 0 ? 
            `<ul style="list-style: none; padding: 0; margin: 0;">
              ${measurements.map((m: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between;">
                  <div>
                    <div style="font-weight: 600;">${m.metricType.replace('_', ' ')}</div>
                  </div>
                  <div style="font-weight: 700; color: var(--mx-primary-600);">${m.value} ${m.unit}</div>
                </li>
              `).join('')}
            </ul>` : 
            `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No measurements recorded yet. Click "+ Measurement" above to log metrics.</div>`
        })}
      </div>
      
      ${task ? renderCard({
        title: 'Linked Task',
        icon: 'check-square',
        content: `
          <div style="display: flex; flex-direction: column; gap: 0.5rem; padding: 0.5rem 0;">
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--mx-text-muted);">Task Type:</span>
              <span style="font-weight: 600;">${task.taskType.replace('_', ' ')}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--mx-text-muted);">Priority:</span>
              ${renderBadge({ label: task.priority, tone: task.priority === 'CRITICAL' ? 'danger' : 'neutral' })}
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--mx-text-muted);">Status:</span>
              ${renderBadge({ label: task.status, tone: task.status === 'COMPLETED' ? 'success' : 'info' })}
            </div>
            ${task.instructions ? `
              <div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px dashed var(--mx-border-light);">
                <span style="color: var(--mx-text-muted); display: block; margin-bottom: 0.25rem;">Instructions:</span>
                <span style="font-size: 0.875rem;">${task.instructions}</span>
              </div>
            ` : ''}
          </div>
        `
      }) : ''}
    </div>

    <!-- Observation Modal -->
    <div id="obs-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Record Field Observation</h3>
        <form onsubmit="submitObservation(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Observation Type</label>
            <select id="obs-type" class="mx-input" style="width: 100%;">
              <option value="CROP_HEALTH">Crop Health & Vigor</option>
              <option value="PEST_DISEASE">Pest / Disease Incidence</option>
              <option value="SOIL_MOISTURE">Soil Moisture Condition</option>
              <option value="WEED_PRESSURE">Weed Pressure</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Severity</label>
            <select id="obs-severity" class="mx-input" style="width: 100%;">
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Description</label>
            <input id="obs-desc" type="text" class="mx-input" style="width: 100%;" placeholder="Uniform germination across 95% of plot" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeObservationModal()">Cancel</button>
            <button type="submit" id="btn-save-obs" class="mx-btn mx-btn--primary">Save Observation</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Measurement Modal -->
    <div id="meas-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Record Field Measurement</h3>
        <form onsubmit="submitMeasurement(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Metric Type</label>
            <select id="meas-type" class="mx-input" style="width: 100%;">
              <option value="PLANT_DENSITY">Plant Density</option>
              <option value="SOIL_PH">Soil pH</option>
              <option value="MOISTURE_CONTENT">Grain Moisture Content</option>
              <option value="CANOPY_COVERAGE">Canopy Coverage</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Value</label>
              <input id="meas-val" type="number" step="0.1" class="mx-input" style="width: 100%;" value="6.5" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Unit</label>
              <input id="meas-unit" type="text" class="mx-input" style="width: 100%;" value="pH" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeMeasurementModal()">Cancel</button>
            <button type="submit" id="btn-save-meas" class="mx-btn mx-btn--primary">Save Measurement</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showFopsBanner(msg, isError) {
        var el = document.getElementById('fops-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openObservationModal() { document.getElementById('obs-modal').style.display = 'flex'; }
      function closeObservationModal() { document.getElementById('obs-modal').style.display = 'none'; }
      function openMeasurementModal() { document.getElementById('meas-modal').style.display = 'flex'; }
      function closeMeasurementModal() { document.getElementById('meas-modal').style.display = 'none'; }

      async function handleVisitLifecycle(action, btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/visits/${visit.visitId}/' + action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to ' + action + ' visit');
          showFopsBanner('Visit status updated to ' + payload.status + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showFopsBanner(err.message || 'Visit transition failed.', true);
          btn.disabled = false;
        }
      }

      async function submitObservation(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-obs');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/visits/${visit.visitId}/observations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              observationType: document.getElementById('obs-type').value,
              severity: document.getElementById('obs-severity').value,
              description: document.getElementById('obs-desc').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to record observation');
          closeObservationModal();
          showFopsBanner('Observation recorded! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showFopsBanner(err.message || 'Failed to record observation.', true);
          btn.disabled = false;
        }
      }

      async function submitMeasurement(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-meas');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/visits/${visit.visitId}/measurements', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              metricType: document.getElementById('meas-type').value,
              value: parseFloat(document.getElementById('meas-val').value),
              unit: document.getElementById('meas-unit').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to record measurement');
          closeMeasurementModal();
          showFopsBanner('Measurement recorded! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showFopsBanner(err.message || 'Failed to record measurement.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Field Operations',
    description: 'Field Operations & Monitoring',
    activeNavId: 'field_operations', 
    user: userContext,
    content
  });
}

