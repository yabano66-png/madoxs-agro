import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';

export function renderFieldOfficerDashboard(data: any, userContext: any): string {
  const visits = data.visits || [];
  const defaultOrgId = data.organizationId || userContext?.organizationId || 'org_001';
  const defaultProjectId = data.projectId || 'proj_001';
  const defaultOfficerId = data.officerId || `fo_${userContext?.userId || 'usr_001'}`;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">Field Operations Workspace</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            Manage your assignments, tasks, scheduled farm visits, and field data collection.
          </p>
        </div>
        <button type="button" class="mx-btn mx-btn--primary mx-btn--sm" onclick="openNewVisitModal()">+ Schedule New Visit</button>
      </header>

      <div id="fo-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'My Assignments',
          icon: 'briefcase',
          content: `<div style="font-size: 2rem; font-weight: 700;">${data.assignmentsCount || 0}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Active zones/projects</div>`
        })}
        ${renderCard({
          title: 'Pending Tasks',
          icon: 'list',
          content: `<div style="font-size: 2rem; font-weight: 700;">${data.tasksCount || 0}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Tasks to complete</div>`
        })}
        ${renderCard({
          title: 'Field Submissions',
          icon: 'upload-cloud',
          content: `<div style="font-size: 2rem; font-weight: 700;">${data.submissionsCount || 0}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Awaiting review</div>`
        })}
      </div>

      <div style="display: grid; grid-template-columns: 1fr; gap: 1rem;">
        ${renderCard({
          title: 'Scheduled & Active Field Visits',
          icon: 'calendar',
          content: visits.length > 0 ? `
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${visits.map((v: any) => `
                <li style="padding: 1rem; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div style="font-weight: 600;">${v.visitPurpose} — <code>${v.visitId}</code></div>
                    <div style="font-size: 0.85rem; color: var(--mx-text-muted);">Scheduled: ${v.scheduledDate || 'Immediate'} • Project: ${v.projectId || defaultProjectId}</div>
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    ${renderBadge({ label: v.status, tone: v.status === 'COMPLETED' ? 'success' : 'info' })}
                    <a href="/visits/${v.visitId}" class="mx-btn mx-btn--primary mx-btn--sm" style="text-decoration: none;">Open Visit &rarr;</a>
                  </div>
                </li>
              `).join('')}
            </ul>
          ` : `<div style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No scheduled visits yet. Click "+ Schedule New Visit" above to plan a farm inspection.</div>`
        })}
      </div>
    </div>

    <!-- Schedule New Visit Modal -->
    <div id="new-visit-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Schedule Field Visit</h3>
        <form onsubmit="submitNewVisit(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Visit Purpose</label>
            <select id="nv-purpose" class="mx-input" style="width: 100%;" required>
              <option value="ROUTINE_MONITORING">Routine Agronomic Monitoring</option>
              <option value="FARM_VERIFICATION">Farm & Boundary Verification</option>
              <option value="PRE_HARVEST_ASSESSMENT">Pre-Harvest Yield Assessment</option>
              <option value="INCIDENT_INVESTIGATION">Pest / Incident Investigation</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Project ID</label>
              <input id="nv-project" type="text" class="mx-input" style="width: 100%;" value="${defaultProjectId}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Scheduled Date</label>
              <input id="nv-date" type="date" class="mx-input" style="width: 100%;" value="${new Date().toISOString().split('T')[0]}" required />
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Target Farm ID (Optional)</label>
            <input id="nv-farm" type="text" class="mx-input" style="width: 100%;" placeholder="frm_001" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeNewVisitModal()">Cancel</button>
            <button type="submit" id="btn-save-visit" class="mx-btn mx-btn--primary">Schedule Visit</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showFoBanner(msg, isError) {
        var el = document.getElementById('fo-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openNewVisitModal() { document.getElementById('new-visit-modal').style.display = 'flex'; }
      function closeNewVisitModal() { document.getElementById('new-visit-modal').style.display = 'none'; }

      async function submitNewVisit(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-visit');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/field/visits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orgId: '${defaultOrgId}',
              officerId: '${defaultOfficerId}',
              projectId: document.getElementById('nv-project').value.trim(),
              visitPurpose: document.getElementById('nv-purpose').value,
              scheduledDate: document.getElementById('nv-date').value,
              targetFarmId: document.getElementById('nv-farm').value.trim() || undefined
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to schedule visit');
          closeNewVisitModal();
          showFoBanner('Visit ' + payload.visitId + ' scheduled! Redirecting to visit details...', false);
          setTimeout(function() { window.location.href = '/visits/' + payload.visitId; }, 600);
        } catch (err) {
          showFoBanner(err.message || 'Failed to schedule visit.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Field Operations',
    description: 'Field officer daily workspace.',
    activeNavId: 'farms',
    user: userContext,
    content
  });
}

