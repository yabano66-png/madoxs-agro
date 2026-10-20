import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export function renderParticipantDashboard(data: any, userContext: any): string {
  const { participant, party, enrollments = [], farms = [], metrics } = data;
  const isUnverifiedVendor = userContext?.accountType === 'VENDOR' && (!userContext?.identityVerification || userContext.identityVerification.status !== 'VERIFIED');
  
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      ${isUnverifiedVendor ? `
      <div id="participant-unverified-vendor-alert" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.15rem 1.35rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
        <div style="display: flex; gap: 0.85rem; align-items: center;">
          <div style="background: #FEF3C7; color: #D97706; padding: 0.6rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderIcon('shield', { size: 24 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.2rem;">
              <strong style="color: #92400E; font-size: 1rem;">Vendor Identity Verification Required</strong>
              <span class="mx-badge mx-badge--warning">Restricted Access</span>
            </div>
            <div style="color: #78350F; font-size: 0.875rem;">
              As a vendor, you must verify your identity (NIN or BVN) in your profile before adding or managing farmers under you.
            </div>
          </div>
        </div>
        <a href="/profile" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.4rem; background: #137749; border-color: #137749; text-decoration: none; font-weight: 700;">
          ${renderIcon('shield-check', { size: 16 })}
          <span>Verify in Profile &rarr;</span>
        </a>
      </div>
      ` : ''}

      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${renderBadge({ label: participant.participantId, tone: 'neutral' })}
            ${renderBadge({ label: participant.status, tone: participant.status === 'ACTIVE' ? 'success' : 'warning' })}
            ${renderBadge({ label: participant.verificationStatus, tone: participant.verificationStatus === 'VERIFIED' ? 'success' : 'danger' })}
          </div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">${party.legalName}</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
            ${participant.participantType.replace('_', ' ')} • KYC ${participant.kycTier.replace('_', ' ')}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn--secondary mx-btn--sm" onclick="openEnrollProjectModal()">+ Enroll in Project</button>
          <button type="button" class="mx-btn mx-btn--secondary mx-btn--sm" onclick="openUpdateParticipantModal()">Update Profile Status</button>
          ${participant.verificationStatus !== 'VERIFIED' ? `<button type="button" class="mx-btn mx-btn--primary mx-btn--sm" onclick="handleQuickVerifyParticipant(this)">Verify Participant</button>` : ''}
        </div>
      </header>

      <div id="part-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Registered Farms',
          icon: 'map',
          content: `<div style="font-size: 2rem; font-weight: 700;">${metrics.totalFarms}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Total registered properties</div>`
        })}
        ${renderCard({
          title: 'Project Enrollments',
          icon: 'briefcase',
          content: `<div style="font-size: 2rem; font-weight: 700;">${metrics.activeProjects}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Active project associations</div>`
        })}
        ${renderCard({
          title: 'Financing Readiness',
          icon: 'dollar-sign',
          content: `<div style="font-size: 2rem; font-weight: 700; color: ${participant.financingReadinessScore > 70 ? 'var(--mx-success-600)' : 'var(--mx-warning-600)'}">${participant.financingReadinessScore} / 100</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Score based on activity & verification</div>`
        })}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
        ${renderCard({
          title: 'Registered Farms',
          icon: 'map',
          content: farms.length > 0 ? `
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${farms.map((f: any) => `
                <li style="padding: 0.85rem 0; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <a href="/farms/${f.farmId}" style="font-weight: 600; color: var(--mx-brand-primary); text-decoration: none;">${f.farmName}</a>
                    <div style="font-size: 0.8rem; color: var(--mx-text-muted);">${f.stateProvince}, ${f.country}</div>
                  </div>
                  ${renderBadge({ label: f.status, tone: f.status === 'ACTIVE' ? 'success' : 'warning' })}
                </li>
              `).join('')}
            </ul>
          ` : `<div style="padding: 1.5rem; text-align: center; color: var(--mx-text-muted);">No farms registered for this participant yet.</div>`
        })}

        ${renderCard({
          title: 'Project Enrollments',
          icon: 'briefcase',
          content: enrollments.length > 0 ? `
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${enrollments.map((e: any) => `
                <li style="padding: 0.85rem 0; border-bottom: 1px solid var(--mx-border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <a href="/projects/${e.projectId}" style="font-weight: 600; color: var(--mx-brand-primary); text-decoration: none;">Project ${e.projectId}</a>
                    <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Enrolled: ${new Date(e.enrolledAt).toLocaleDateString()}</div>
                  </div>
                  ${renderBadge({ label: e.enrollmentStatus, tone: e.enrollmentStatus === 'ACTIVE' ? 'success' : 'neutral' })}
                </li>
              `).join('')}
            </ul>
          ` : `<div style="padding: 1.5rem; text-align: center; color: var(--mx-text-muted);">Not enrolled in any projects yet. Click "+ Enroll in Project" above.</div>`
        })}
      </div>
    </div>

    <!-- Update Participant Status Modal -->
    <div id="part-status-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Update Participant Status & KYC Verification</h3>
        <form onsubmit="submitParticipantStatus(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Participant Status</label>
            <select id="ps-status" class="mx-input" style="width: 100%;">
              <option value="ACTIVE" ${participant.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
              <option value="PENDING_VERIFICATION" ${participant.status === 'PENDING_VERIFICATION' ? 'selected' : ''}>PENDING_VERIFICATION</option>
              <option value="SUSPENDED" ${participant.status === 'SUSPENDED' ? 'selected' : ''}>SUSPENDED</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Verification Status</label>
            <select id="ps-verify" class="mx-input" style="width: 100%;">
              <option value="VERIFIED" ${participant.verificationStatus === 'VERIFIED' ? 'selected' : ''}>VERIFIED</option>
              <option value="UNVERIFIED" ${participant.verificationStatus === 'UNVERIFIED' ? 'selected' : ''}>UNVERIFIED</option>
              <option value="REJECTED" ${participant.verificationStatus === 'REJECTED' ? 'selected' : ''}>REJECTED</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeUpdateParticipantModal()">Cancel</button>
            <button type="submit" id="btn-save-part" class="mx-btn mx-btn--primary">Save Status</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Enroll in Project Modal -->
    <div id="part-enroll-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Enroll Participant in Project</h3>
        <form onsubmit="submitEnrollParticipant(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Project ID</label>
            <input id="pe-project" type="text" class="mx-input" style="width: 100%;" value="proj_001" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeEnrollProjectModal()">Cancel</button>
            <button type="submit" id="btn-enroll-part" class="mx-btn mx-btn--primary">Confirm Enrollment</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showPartBanner(msg, isError) {
        var el = document.getElementById('part-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openUpdateParticipantModal() { document.getElementById('part-status-modal').style.display = 'flex'; }
      function closeUpdateParticipantModal() { document.getElementById('part-status-modal').style.display = 'none'; }
      function openEnrollProjectModal() { document.getElementById('part-enroll-modal').style.display = 'flex'; }
      function closeEnrollProjectModal() { document.getElementById('part-enroll-modal').style.display = 'none'; }

      async function handleQuickVerifyParticipant(btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/participants/${participant.participantId}/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orgId: '${participant.primaryOrganizationId}',
              status: 'ACTIVE',
              verificationStatus: 'VERIFIED'
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Verification failed');
          showPartBanner('Participant verified and activated! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showPartBanner(err.message || 'Verification failed.', true);
          btn.disabled = false;
        }
      }

      async function submitParticipantStatus(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-part');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/participants/${participant.participantId}/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orgId: '${participant.primaryOrganizationId}',
              status: document.getElementById('ps-status').value,
              verificationStatus: document.getElementById('ps-verify').value
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update status');
          closeUpdateParticipantModal();
          showPartBanner('Participant status updated to ' + payload.status + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showPartBanner(err.message || 'Failed to update status.', true);
          btn.disabled = false;
        }
      }

      async function submitEnrollParticipant(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-enroll-part');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/participants/${participant.participantId}/enroll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orgId: '${participant.primaryOrganizationId}',
              projectId: document.getElementById('pe-project').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to enroll participant');
          closeEnrollProjectModal();
          showPartBanner('Enrolled in project ' + payload.projectId + '! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          showPartBanner(err.message || 'Enrollment failed.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: party.legalName,
    description: 'Centralized Participant Profile',
    activeNavId: 'participants', 
    user: userContext,
    content
  });
}

