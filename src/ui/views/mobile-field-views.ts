/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP)
 * Module 4 & Phase 4 — Mobile Field Companion UI View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Responsive touch-first mobile interface for farmers, field officers, suppliers & warehouse operators
 * - PWA integration (manifest & service worker hooks)
 * - Offline Outbox queue manager with persistent client-side storage (localStorage)
 * - Unsynchronized / Synced / Conflict state tracking
 * - Field visit, observation, agronomic activity, and harvest capture modals
 */

import { renderBadge } from '../components/badges.ts';
import { renderButton } from '../components/buttons.ts';
import { renderModal } from '../components/feedback.ts';
import type { MobileBootstrapData } from '../../types/mobile-sync.ts';

export function renderMobileFieldCompanionPage(bootstrap: MobileBootstrapData): string {
  const { user, activeRole, assignedFarms, assignedTasks, recentVisits, recentObservations, recentActivities, recentHarvests, referenceData } = bootstrap;

  const roleTone = (role: string): 'success' | 'warning' | 'info' | 'neutral' => {
    if (role === 'FIELD_OFFICER') return 'info';
    if (role === 'FARMER') return 'success';
    if (role === 'SUPPLIER' || role === 'AGGREGATOR') return 'warning';
    return 'neutral';
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#15803d" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="description" content="MAIP Shared Mobile Field Companion for agricultural fieldwork, crop activities, and harvest recording." />
  <title>MAIP Mobile Field Companion</title>
  <link rel="manifest" href="/manifest.json" />
  <style>
    :root {
      --primary: #15803d;
      --primary-dark: #166534;
      --primary-light: #dcfce7;
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --text-muted: #64748b;
      --warning: #d97706;
      --danger: #dc2626;
      --radius: 12px;
      --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    body {
      margin: 0;
      padding: 0;
      font-family: var(--font-family);
      background: var(--bg);
      color: var(--text);
      font-size: 15px;
      line-height: 1.45;
      padding-bottom: 84px; /* Space for bottom nav */
    }
    header {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .brand-title {
      font-size: 17px;
      font-weight: 700;
      color: var(--primary-dark);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .network-pill {
      font-size: 12px;
      padding: 4px 10px;
      border-radius: 9999px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #a7f3d0;
      transition: all 0.2s;
    }
    .network-pill.offline {
      background: #fffbeb;
      color: #92400e;
      border-color: #fde68a;
    }
    .sync-badge {
      font-size: 12px;
      padding: 4px 8px;
      border-radius: 6px;
      font-weight: 600;
      background: #eff6ff;
      color: #1e40af;
      cursor: pointer;
    }
    .sync-badge.has-pending {
      background: #fff7ed;
      color: #c2410c;
    }
    .sync-badge.has-conflict {
      background: #fef2f2;
      color: #b91c1c;
      animation: pulse 1.5s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    .content {
      padding: 16px;
      max-width: 600px;
      margin: 0 auto;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      margin-bottom: 16px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.03);
    }
    .card-title {
      font-size: 15px;
      font-weight: 700;
      margin: 0 0 8px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .btn {
      min-height: 48px;
      padding: 0 16px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 15px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: none;
      text-decoration: none;
      width: 100%;
      touch-action: manipulation;
    }
    .btn-primary { background: var(--primary); color: #ffffff; }
    .btn-primary:active { background: var(--primary-dark); }
    .btn-secondary { background: #f1f5f9; color: #334155; border: 1px solid var(--border); }
    .btn-secondary:active { background: #e2e8f0; }
    .btn-sm { min-height: 36px; padding: 0 12px; font-size: 13px; width: auto; }
    .btn-warning { background: var(--warning); color: #ffffff; }
    .btn-danger { background: var(--danger); color: #ffffff; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
    .stat-box {
      background: var(--bg);
      border-radius: 8px;
      padding: 12px;
      text-align: center;
    }
    .stat-val { font-size: 20px; font-weight: 700; color: var(--text); }
    .stat-label { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .list-item {
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .list-item:last-child { border-bottom: none; }
    .form-group { margin-bottom: 14px; }
    .form-group label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 4px; color: #334155; }
    .form-input, .form-select, .form-textarea {
      width: 100%;
      min-height: 48px;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid var(--border);
      font-size: 15px;
      background: #ffffff;
      font-family: inherit;
    }
    .form-textarea { min-height: 80px; resize: vertical; }
    /* Bottom Navigation */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: var(--surface);
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-around;
      padding: 8px 4px calc(8px + env(safe-area-inset-bottom, 0px));
      z-index: 50;
      box-shadow: 0 -2px 10px rgba(0,0,0,0.05);
    }
    .nav-tab {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      cursor: pointer;
      flex: 1;
      min-height: 48px;
      justify-content: center;
      border: none;
      background: transparent;
      padding: 0;
    }
    .nav-tab.active { color: var(--primary); }
    .tab-content { display: none; }
    .tab-content.active { display: block; }
    /* Status Pills */
    .pill { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; }
    .pill-synced { background: #dcfce7; color: #15803d; }
    .pill-unsynced { background: #fef3c7; color: #92400e; }
    .pill-conflict { background: #fee2e2; color: #b91c1c; }
    .pill-rejected { background: #f1f5f9; color: #475569; }
    /* Modal styles */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      z-index: 100;
      display: none;
      align-items: flex-end;
      justify-content: center;
    }
    .modal-overlay.open { display: flex; }
    .modal-sheet {
      background: #ffffff;
      width: 100%;
      max-width: 600px;
      border-radius: 16px 16px 0 0;
      padding: 20px 16px calc(20px + env(safe-area-inset-bottom, 0px));
      max-height: 90vh;
      overflow-y: auto;
      animation: slideUp 0.25s ease-out;
    }
    @keyframes slideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
  </style>
</head>
<body>

  <!-- Top Sticky Header -->
  <header>
    <div>
      <div class="brand-title">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z"></path><path d="m9 12 2 2 4-4"></path></svg>
        MAIP Field
      </div>
      <div style="font-size: 12px; color: var(--text-muted);">${user.fullName} (${activeRole})</div>
    </div>
    <div style="display: flex; align-items: center; gap: 8px;">
      <div id="netStatus" class="network-pill">
        <span style="font-size: 10px;">●</span> Online
      </div>
      <div id="syncBadge" class="sync-badge" onclick="switchTab('outbox')">
        <span id="pendingCount">0</span> Outbox
      </div>
    </div>
  </header>

  <!-- Main View Container -->
  <main class="content">

    <!-- TAB 1: OVERVIEW & QUICK ACTIONS -->
    <section id="tab-overview" class="tab-content active">
      <div class="card">
        <div class="card-title">
          <span>Field Operations Snapshot</span>
          <span class="pill pill-synced">Live Authoritative</span>
        </div>
        <div class="grid-2">
          <div class="stat-box">
            <div class="stat-val">${assignedFarms.length}</div>
            <div class="stat-label">Assigned Farms</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">${assignedTasks.length}</div>
            <div class="stat-label">Active Tasks</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">${recentVisits.length}</div>
            <div class="stat-label">Field Visits</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">${recentHarvests.length}</div>
            <div class="stat-label">Harvest Logs</div>
          </div>
        </div>
      </div>

      <!-- Quick Action Triggers (Work online or offline) -->
      <div class="card">
        <div class="card-title">Quick Field Data Capture</div>
        <p style="font-size: 13px; color: var(--text-muted); margin: 0 0 12px 0;">
          All field records are saved locally first and synchronize automatically when connectivity is available.
        </p>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <button type="button" class="btn btn-primary" onclick="openCaptureModal('visitModal')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle></svg>
            Start / Record Field Visit
          </button>
          <button type="button" class="btn btn-secondary" onclick="openCaptureModal('obsModal')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            Record Crop Observation / Pest Alert
          </button>
          <button type="button" class="btn btn-secondary" onclick="openCaptureModal('actModal')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            Log Agronomic Activity (Planting, Fertilizer, Weeding)
          </button>
          <button type="button" class="btn btn-secondary" onclick="openCaptureModal('harvestModal')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><line x1="3" y1="6" x2="21" y2="6"></line></svg>
            Record Harvest Event & Bags
          </button>
        </div>
      </div>

      <!-- Assigned Field Tasks -->
      <div class="card">
        <div class="card-title">Assigned Field Tasks (${assignedTasks.length})</div>
        ${assignedTasks.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">No tasks assigned at this time.</p>' : `
          <div>
            ${assignedTasks.slice(0, 5).map(t => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${t.taskType.replace(/_/g, ' ')}</strong>
                  <span style="font-size:12px;color:var(--text-muted);">Due: ${t.dueDate || 'Immediate'} | Priority: ${t.priority}</span>
                </div>
                <div>
                  <span class="pill ${t.status === 'COMPLETED' ? 'pill-synced' : 'pill-unsynced'}">${t.status}</span>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </section>

    <!-- TAB 2: FARMS & CROP CYCLES -->
    <section id="tab-farms" class="tab-content">
      <div class="card">
        <div class="card-title">Assigned Farms & Plots (${assignedFarms.length})</div>
        ${assignedFarms.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">No farms assigned to this account.</p>' : `
          <div>
            ${assignedFarms.map(f => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${f.farmName || (f as any).name || 'Farm'}</strong>
                  <span style="font-size:12px;color:var(--text-muted);">${f.stateProvince || (f as any).state || ''}${(f as any).lgaDistrict || (f as any).lga ? ', ' + ((f as any).lgaDistrict || (f as any).lga) : ''} • ${f.calculatedAreaHa || (f as any).totalHectares || ''} Ha</span>
                </div>
                <span class="pill pill-synced">${f.verificationStatus || (f as any).status || 'ACTIVE'}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <div class="card-title">Active Crop Seasons & Cycles (${bootstrap.activeCropCycles.length})</div>
        ${bootstrap.activeCropCycles.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">Zero active crop cycles registered.</p>' : `
          <div>
            ${bootstrap.activeCropCycles.map(c => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${c.cropCode} (${c.seasonCode})</strong>
                  <span style="font-size:12px;color:var(--text-muted);">Area: ${c.cultivatedAreaHa} Ha • Expected: ${c.expectedYieldMtPerHa} MT/Ha</span>
                </div>
                <span class="pill pill-synced">${c.status}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </section>

    <!-- TAB 3: VISITS & OBSERVATIONS -->
    <section id="tab-visits" class="tab-content">
      <div class="card">
        <div class="card-title">Field Visits (${recentVisits.length})</div>
        ${recentVisits.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">Zero field visits logged.</p>' : `
          <div>
            ${recentVisits.map(v => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${v.visitPurpose}</strong>
                  <span style="font-size:12px;color:var(--text-muted);">${v.scheduledDate || v.startedAt || v.createdAt}</span>
                </div>
                <span class="pill ${v.status === 'COMPLETED' ? 'pill-synced' : 'pill-unsynced'}">${v.status}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <div class="card-title">Field Observations & Alerts (${recentObservations.length})</div>
        ${recentObservations.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">No observations recorded yet.</p>' : `
          <div>
            ${recentObservations.map(o => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${o.observationType} (${o.severity || 'MEDIUM'})</strong>
                  <span style="font-size:12px;color:var(--text-muted);">${o.description}</span>
                </div>
                <span class="pill pill-synced">${o.createdAt.split('T')[0]}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </section>

    <!-- TAB 4: HARVESTS & COMMODITIES -->
    <section id="tab-harvests" class="tab-content">
      <div class="card">
        <div class="card-title">Recorded Harvest Events (${recentHarvests.length})</div>
        ${recentHarvests.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">Zero harvest events recorded yet.</p>' : `
          <div>
            ${recentHarvests.map(h => `
              <div class="list-item">
                <div>
                  <strong style="display:block;">${h.qualityGrade || 'GRADE_A'} • ${Number(h.recordedNetWeightKg).toLocaleString()} KG</strong>
                  <span style="font-size:12px;color:var(--text-muted);">${h.harvestDate} • ${h.grossBags || 0} Bags • Moisture: ${h.fieldMoisturePct || 'N/A'}%</span>
                </div>
                <span class="pill pill-synced">${h.verificationStatus}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </section>

    <!-- TAB 5: OFFLINE SYNC OUTBOX -->
    <section id="tab-outbox" class="tab-content">
      <div class="card">
        <div class="card-title">
          <span>Offline Sync Outbox Queue</span>
          <button type="button" class="btn btn-secondary btn-sm" onclick="triggerManualSync()">
            ⚡ Sync Now
          </button>
        </div>
        <p style="font-size: 13px; color: var(--text-muted); margin: 0 0 12px 0;">
          Queued mutations saved locally on this mobile device. They survive browser restarts and sync idempotently to the server.
        </p>

        <!-- Network Simulation Toggle for Field Testing -->
        <div style="padding: 10px; background: var(--bg); border-radius: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; font-weight: 600;">Simulate Field Network Loss:</span>
          <button type="button" id="offlineToggleBtn" class="btn btn-secondary btn-sm" onclick="toggleSimulatedOffline()">
            Test Offline Mode (Simulate)
          </button>
        </div>

        <div id="outboxEmptyMsg" style="color: var(--text-muted); font-size: 13px; text-align: center; padding: 24px 0;">
          Outbox queue is empty. All local work is synchronized.
        </div>
        <div id="outboxList"></div>
      </div>
    </section>

  </main>

  <!-- Bottom Navigation Bar -->
  <nav class="bottom-nav">
    <button type="button" class="nav-tab active" onclick="switchTab('overview')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
      Home
    </button>
    <button type="button" class="nav-tab" onclick="switchTab('farms')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
      Farms
    </button>
    <button type="button" class="nav-tab" onclick="switchTab('visits')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path><circle cx="12" cy="10" r="3"></circle></svg>
      Visits
    </button>
    <button type="button" class="nav-tab" onclick="switchTab('harvests')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path></svg>
      Harvests
    </button>
    <button type="button" class="nav-tab" onclick="switchTab('outbox')">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
      Outbox
    </button>
  </nav>

  <!-- MODAL: Start / Complete Field Visit -->
  <div id="visitModal" class="modal-overlay">
    <div class="modal-sheet">
      <h3 style="margin: 0 0 12px 0;">Record Field Visit</h3>
      <form onsubmit="queueFieldVisit(event)">
        <div class="form-group">
          <label>Target Farm</label>
          <select id="visitFarmId" class="form-select" required>
            ${assignedFarms.map(f => `<option value="${f.farmId}">${f.farmName} (${f.stateProvince})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Visit Purpose / Objective</label>
          <input type="text" id="visitPurpose" class="form-input" value="Routine Crop Health Inspection" required />
        </div>
        <div class="form-group">
          <label>Summary Findings & Recommendations</label>
          <textarea id="visitFindings" class="form-textarea" placeholder="Note crop stage, moisture condition, pest observations..."></textarea>
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
          <button type="button" class="btn btn-secondary" onclick="closeCaptureModal('visitModal')">Cancel</button>
          <button type="submit" class="btn btn-primary">Save to Outbox</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: Record Field Observation -->
  <div id="obsModal" class="modal-overlay">
    <div class="modal-sheet">
      <h3 style="margin: 0 0 12px 0;">Record Crop Observation / Alert</h3>
      <form onsubmit="queueObservation(event)">
        <div class="form-group">
          <label>Observation Category</label>
          <select id="obsType" class="form-select">
            ${referenceData.observationTypes.map(t => `<option value="${t}">${t.replace(/_/g, ' ')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Severity Level</label>
          <select id="obsSeverity" class="form-select">
            <option value="LOW">LOW</option>
            <option value="MEDIUM" selected>MEDIUM</option>
            <option value="HIGH">HIGH (Action Required)</option>
            <option value="CRITICAL">CRITICAL (Immediate Outbreak)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Detailed Description</label>
          <textarea id="obsDesc" class="form-textarea" required placeholder="Describe symptoms, pest spread, or weather damage..."></textarea>
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
          <button type="button" class="btn btn-secondary" onclick="closeCaptureModal('obsModal')">Cancel</button>
          <button type="submit" class="btn btn-primary">Save to Outbox</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: Record Agronomic Activity -->
  <div id="actModal" class="modal-overlay">
    <div class="modal-sheet">
      <h3 style="margin: 0 0 12px 0;">Log Agronomic Activity</h3>
      <form onsubmit="queueActivity(event)">
        <div class="form-group">
          <label>Target Crop Cycle</label>
          <select id="actCycleId" class="form-select" required>
            ${bootstrap.activeCropCycles.map(c => `<option value="${c.cropCycleId}">${c.cropCode} (${c.seasonCode} - ${c.status})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Activity Type</label>
          <select id="actType" class="form-select">
            ${referenceData.activityTypes.map(t => `<option value="${t}">${t.replace(/_/g, ' ')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Activity Date</label>
          <input type="date" id="actDate" class="form-input" value="${new Date().toISOString().split('T')[0]}" required />
        </div>
        <div class="form-group">
          <label>Observations / Inputs Applied</label>
          <textarea id="actNotes" class="form-textarea" placeholder="Inputs applied, labor count, weather notes..."></textarea>
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
          <button type="button" class="btn btn-secondary" onclick="closeCaptureModal('actModal')">Cancel</button>
          <button type="submit" class="btn btn-primary">Save to Outbox</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: Record Harvest Event -->
  <div id="harvestModal" class="modal-overlay">
    <div class="modal-sheet">
      <h3 style="margin: 0 0 12px 0;">Record Harvest Event</h3>
      <form onsubmit="queueHarvest(event)">
        <div class="form-group">
          <label>Target Crop Cycle</label>
          <select id="hrvCycleId" class="form-select" required>
            ${bootstrap.activeCropCycles.map(c => `<option value="${c.cropCycleId}">${c.cropCode} (${c.seasonCode})</option>`).join('')}
          </select>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label>Gross Bags (50kg est.)</label>
            <input type="number" id="hrvBags" class="form-input" value="20" min="1" required oninput="calcNetHarvest()" />
          </div>
          <div class="form-group">
            <label>Field Moisture (%)</label>
            <input type="number" id="hrvMoisture" class="form-input" value="13.5" step="0.1" min="5" max="35" />
          </div>
        </div>
        <div class="form-group">
          <label>Calculated Net Weight (KG)</label>
          <input type="number" id="hrvNetKg" class="form-input" value="990" readonly style="background:#f1f5f9;font-weight:700;" />
        </div>
        <div class="form-group">
          <label>Quality Grade</label>
          <select id="hrvGrade" class="form-select">
            <option value="GRADE_A">GRADE_A (Export/Commercial Premium)</option>
            <option value="GRADE_B">GRADE_B (Standard Milling)</option>
            <option value="GRADE_C">GRADE_C (Feed / Distillation)</option>
          </select>
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
          <button type="button" class="btn btn-secondary" onclick="closeCaptureModal('harvestModal')">Cancel</button>
          <button type="submit" class="btn btn-primary">Save to Outbox</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Client-Side Synchronization & Outbox Script -->
  <script>
    const OUTBOX_STORAGE_KEY = 'maip_mobile_offline_outbox_v1';
    let isSimulatedOffline = false;

    // Load initial outbox from localStorage
    function getOutbox() {
      try {
        return JSON.parse(localStorage.getItem(OUTBOX_STORAGE_KEY) || '[]');
      } catch {
        return [];
      }
    }

    function saveOutbox(items) {
      localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(items));
      renderOutbox();
    }

    function generateIdempotencyKey(prefix) {
      return (prefix || 'mob') + '_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    }

    function switchTab(tabName) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
      const target = document.getElementById('tab-' + tabName);
      if (target) target.classList.add('active');
      window.scrollTo(0, 0);
    }

    function openCaptureModal(modalId) {
      document.getElementById(modalId).classList.add('open');
    }

    function closeCaptureModal(modalId) {
      document.getElementById(modalId).classList.remove('open');
    }

    function calcNetHarvest() {
      const bags = parseInt(document.getElementById('hrvBags').value || '0', 10);
      const tare = 0.5; // 0.5kg per bag
      const net = Math.max(0, (bags * 50) - (bags * tare));
      document.getElementById('hrvNetKg').value = net;
    }

    function toggleSimulatedOffline() {
      isSimulatedOffline = !isSimulatedOffline;
      const btn = document.getElementById('offlineToggleBtn');
      const netStatus = document.getElementById('netStatus');
      if (isSimulatedOffline) {
        btn.textContent = 'Go Online';
        netStatus.classList.add('offline');
        netStatus.innerHTML = '<span style="font-size:10px;">○</span> Offline (Simulated)';
      } else {
        btn.textContent = 'Simulate Offline';
        netStatus.classList.remove('offline');
        netStatus.innerHTML = '<span style="font-size:10px;">●</span> Online';
        triggerManualSync();
      }
    }

    // Modal queue handlers
    function queueFieldVisit(event) {
      event.preventDefault();
      const farmId = document.getElementById('visitFarmId').value;
      const visitPurpose = document.getElementById('visitPurpose').value;
      const summaryFindings = document.getElementById('visitFindings').value;
      const item = {
        clientMutationId: generateIdempotencyKey('mut_vis'),
        idempotencyKey: generateIdempotencyKey('idem_vis'),
        mutationType: 'FIELD_VISIT_START',
        entityType: 'FieldVisit',
        entityId: 'vis_' + Date.now().toString(36),
        clientTimestamp: new Date().toISOString(),
        payload: { farmId, visitPurpose, summaryFindings },
        status: 'UNSYNCHRONIZED'
      };
      const outbox = getOutbox();
      outbox.push(item);
      saveOutbox(outbox);
      closeCaptureModal('visitModal');
      triggerManualSync();
    }

    function queueObservation(event) {
      event.preventDefault();
      const observationType = document.getElementById('obsType').value;
      const severity = document.getElementById('obsSeverity').value;
      const description = document.getElementById('obsDesc').value;
      const item = {
        clientMutationId: generateIdempotencyKey('mut_obs'),
        idempotencyKey: generateIdempotencyKey('idem_obs'),
        mutationType: 'FIELD_OBSERVATION_CREATE',
        entityType: 'FieldObservation',
        clientTimestamp: new Date().toISOString(),
        payload: {
          visitId: 'vis_offline_current',
          observationType,
          severity,
          description
        },
        status: 'UNSYNCHRONIZED'
      };
      const outbox = getOutbox();
      outbox.push(item);
      saveOutbox(outbox);
      closeCaptureModal('obsModal');
      triggerManualSync();
    }

    function queueActivity(event) {
      event.preventDefault();
      const cropCycleId = document.getElementById('actCycleId').value;
      const activityType = document.getElementById('actType').value;
      const activityDate = document.getElementById('actDate').value;
      const observations = document.getElementById('actNotes').value;
      const item = {
        clientMutationId: generateIdempotencyKey('mut_act'),
        idempotencyKey: generateIdempotencyKey('idem_act'),
        mutationType: 'AGRONOMIC_ACTIVITY_RECORD',
        entityType: 'AgronomicActivity',
        clientTimestamp: new Date().toISOString(),
        payload: { cropCycleId, activityType, activityDate, observations },
        status: 'UNSYNCHRONIZED'
      };
      const outbox = getOutbox();
      outbox.push(item);
      saveOutbox(outbox);
      closeCaptureModal('actModal');
      triggerManualSync();
    }

    function queueHarvest(event) {
      event.preventDefault();
      const cropCycleId = document.getElementById('hrvCycleId').value;
      const grossBags = parseInt(document.getElementById('hrvBags').value, 10);
      const fieldMoisturePct = parseFloat(document.getElementById('hrvMoisture').value);
      const recordedNetWeightKg = parseFloat(document.getElementById('hrvNetKg').value);
      const qualityGrade = document.getElementById('hrvGrade').value;
      const item = {
        clientMutationId: generateIdempotencyKey('mut_hrv'),
        idempotencyKey: generateIdempotencyKey('idem_hrv'),
        mutationType: 'HARVEST_EVENT_RECORD',
        entityType: 'HarvestEvent',
        clientTimestamp: new Date().toISOString(),
        payload: { cropCycleId, grossBags, fieldMoisturePct, recordedNetWeightKg, qualityGrade },
        status: 'UNSYNCHRONIZED'
      };
      const outbox = getOutbox();
      outbox.push(item);
      saveOutbox(outbox);
      closeCaptureModal('harvestModal');
      triggerManualSync();
    }

    function renderOutbox() {
      const outbox = getOutbox();
      const listEl = document.getElementById('outboxList');
      const emptyEl = document.getElementById('outboxEmptyMsg');
      const countEl = document.getElementById('pendingCount');
      const badgeEl = document.getElementById('syncBadge');

      const unsyncedCount = outbox.filter(i => i.status === 'UNSYNCHRONIZED' || i.status === 'CONFLICT').length;
      countEl.textContent = unsyncedCount;
      if (unsyncedCount > 0) {
        badgeEl.classList.add('has-pending');
      } else {
        badgeEl.classList.remove('has-pending');
      }

      if (outbox.length === 0) {
        emptyEl.style.display = 'block';
        listEl.innerHTML = '';
        return;
      }
      emptyEl.style.display = 'none';

      listEl.innerHTML = outbox.map(item => {
        let pillClass = 'pill-unsynced';
        if (item.status === 'SYNCED') pillClass = 'pill-synced';
        if (item.status === 'CONFLICT') pillClass = 'pill-conflict';
        if (item.status === 'REJECTED') pillClass = 'pill-rejected';

        return '<div class="list-item">' +
          '<div>' +
            '<strong style="display:block;">' + item.mutationType.replace(/_/g, ' ') + '</strong>' +
            '<span style="font-size:12px;color:var(--text-muted);">' + item.clientTimestamp.split('T')[1].slice(0,8) + ' • Key: ' + item.idempotencyKey.slice(0, 14) + '...</span>' +
            (item.lastErrorMessage ? '<div style="font-size:11px;color:#dc2626;margin-top:2px;">' + item.lastErrorMessage + '</div>' : '') +
          '</div>' +
          '<div>' +
            '<span class="pill ' + pillClass + '">' + item.status + '</span>' +
            (item.status === 'CONFLICT' ? ' <button type="button" class="btn btn-warning btn-sm" onclick="resolveConflictPrompt(\\'' + item.clientMutationId + '\\')">Resolve</button>' : '') +
          '</div>' +
        '</div>';
      }).join('');
    }

    async function triggerManualSync() {
      if (isSimulatedOffline || !navigator.onLine) {
        return;
      }

      const outbox = getOutbox();
      const pendingItems = outbox.filter(i => i.status === 'UNSYNCHRONIZED');
      if (pendingItems.length === 0) return;

      try {
        const res = await fetch('/api/v1/mobile/sync/push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId: 'pwa_' + (navigator.userAgent.match(/\\b\\w+\\b/g) || ['client'])[0],
            mutations: pendingItems
          })
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Server rejected sync request.');
        }

        const data = await res.json();
        const resultsMap = new Map();
        for (const r of data.results) {
          resultsMap.set(r.clientMutationId, r);
        }

        for (const item of outbox) {
          if (resultsMap.has(item.clientMutationId)) {
            const r = resultsMap.get(item.clientMutationId);
            item.status = r.status;
            if (r.error) item.lastErrorMessage = r.error;
            if (r.conflictDetails) item.conflictDetails = r.conflictDetails;
          }
        }

        saveOutbox(outbox);
      } catch (err) {
        console.warn('Sync attempt deferred:', err.message);
      }
    }

    async function resolveConflictPrompt(clientMutationId) {
      const choice = confirm("Conflict detected on server.\\n\\nPress OK to accept the server's authoritative version, or Cancel to force your local field observation.");
      const strategy = choice ? 'ACCEPT_SERVER' : 'FORCE_CLIENT';

      try {
        const res = await fetch('/api/v1/mobile/sync/resolve-conflict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientMutationId,
            resolutionStrategy: strategy
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const outbox = getOutbox();
          const target = outbox.find(i => i.clientMutationId === clientMutationId);
          if (target) {
            target.status = 'SYNCED';
            target.lastErrorMessage = undefined;
          }
          saveOutbox(outbox);
          alert('Conflict resolved: ' + data.resolutionStatus);
        }
      } catch (err) {
        alert('Failed to resolve conflict: ' + err.message);
      }
    }

    // Register Service Worker for PWA offline capabilities
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(err => {
          console.log('ServiceWorker registration deferred:', err);
        });
      });
    }

    // Online/Offline detection
    window.addEventListener('online', () => {
      if (!isSimulatedOffline) {
        document.getElementById('netStatus').classList.remove('offline');
        document.getElementById('netStatus').innerHTML = '<span style="font-size:10px;">●</span> Online';
        triggerManualSync();
      }
    });

    window.addEventListener('offline', () => {
      document.getElementById('netStatus').classList.add('offline');
      document.getElementById('netStatus').innerHTML = '<span style="font-size:10px;">○</span> Offline';
    });

    // Initial render
    renderOutbox();
    setInterval(triggerManualSync, 15000); // Background sync every 15s
  </script>
</body>
</html>`;
}
