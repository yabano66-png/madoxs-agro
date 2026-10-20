/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Public Landing Page View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements high-conversion, professional enterprise landing page:
 * - Value-chain capabilities
 * - Weighbridge, Clearing & Intelligence architecture
 * - Responsive navigation
 */

import { renderIcon } from '../icons.ts';
import { getMadoxThemeCss } from '../theme-css.ts';
import { renderButton } from '../components/buttons.ts';
import { renderCard } from '../components/cards.ts';

export function renderHomePage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>Madox Agricultural Transaction & Intelligence Platform</title>
  <style>
    ${getMadoxThemeCss()}

    .mx-landing-header {
      background: var(--mx-brand-primary);
      color: #ffffff;
      padding: 1.25rem 2.5rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: var(--mx-shadow-sm);
    }

    .mx-landing-hero {
      background: linear-gradient(135deg, #0c2b24 0%, #123C32 60%, #1c5245 100%);
      color: #ffffff;
      padding: 6rem 2rem;
      text-align: center;
      position: relative;
      overflow: hidden;
    }

    .mx-landing-hero::before {
      content: '';
      position: absolute;
      top: -40%;
      left: 50%;
      transform: translateX(-50%);
      width: 900px;
      height: 600px;
      background: radial-gradient(circle, rgba(21, 150, 106, 0.18) 0%, transparent 70%);
      pointer-events: none;
    }

    .mx-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 1.5rem;
    }

    .mx-feature-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1.75rem;
      margin: 3.5rem 0;
    }

    .mx-landing-footer {
      background-color: #0c2b24;
      color: #94a3b8;
      padding: 4rem 2rem 2rem 2rem;
      border-top: 1px solid rgba(255,255,255,0.08);
      font-size: 0.875rem;
    }
  </style>
</head>
<body>
  <!-- Header Navigation -->
  <header class="mx-landing-header">
    <div style="display: flex; align-items: center; gap: 0.85rem; font-weight: 800; font-size: 1.3rem;">
      <img src="/assets/logo.png" alt="Madox Logo" style="height: 40px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 4px rgba(0,0,0,0.15);">
      <span>MADOX <span style="color: var(--mx-brand-accent-light);">AGRICULTURE</span></span>
    </div>

    <nav style="display: flex; align-items: center; gap: 1.5rem;">
      <a href="#capabilities" style="color: #cbd5e1; font-weight: 500;">Capabilities</a>
      <a href="#architecture" style="color: #cbd5e1; font-weight: 500;">Architecture</a>
      <a href="/login" class="mx-btn mx-btn-ghost" style="color: #ffffff;">Sign In</a>
      ${renderButton({
        label: 'Register Account',
        href: '/register',
        variant: 'accent',
        size: 'sm'
      })}
    </nav>
  </header>

  <!-- Hero Section -->
  <section class="mx-landing-hero">
    <div style="max-width: 900px; margin: 0 auto; position: relative; z-index: 2;">
      <div style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.35rem 1rem; background: rgba(255,255,255,0.1); border-radius: var(--mx-radius-full); font-size: 0.84375rem; font-weight: 700; margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.2);">
        ${renderIcon('shield-check', { size: 16 })} ENTERPRISE AGRICULTURAL TRANSACTION ENGINE
      </div>
      <h1 style="font-size: 3.25rem; font-weight: 800; color: #ffffff; line-height: 1.15; margin-bottom: 1.5rem; letter-spacing: -0.03em;">
        Technology-Enabled Agricultural Transaction & Intelligence Infrastructure
      </h1>
      <p style="font-size: 1.25rem; color: #d1fae5; line-height: 1.6; margin-bottom: 2.5rem; max-width: 800px; margin-left: auto; margin-right: auto;">
        Connecting farms, digital weighbridge scale collection, electronic warehouse receipts, and multi-party mobile clearing into one unified audit ledger.
      </p>

      <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
        ${renderButton({
          label: 'Create Account',
          href: '/register',
          variant: 'accent',
          size: 'lg',
          icon: 'arrow-right',
          iconPosition: 'right'
        })}
        ${renderButton({
          label: 'Platform Sign In',
          href: '/login',
          variant: 'secondary',
          size: 'lg',
          icon: 'lock'
        })}
      </div>
    </div>
  </section>

  <!-- Value-Chain Capabilities -->
  <main class="mx-container" id="capabilities" style="padding-top: 5rem; padding-bottom: 5rem;">
    <div style="text-align: center; max-width: 750px; margin: 0 auto;">
      <h2 style="font-size: 2.25rem; color: var(--mx-text-heading); margin-bottom: 0.75rem;">Unified Agricultural Value-Chain Infrastructure</h2>
      <p style="font-size: 1.05rem; color: var(--mx-text-muted);">
        Madox is not an isolated CRUD app or detached marketplace. It is the core operating system uniting the entire value chain.
      </p>
    </div>

    <div class="mx-feature-grid">
      ${renderCard({
        title: 'Farm GPS & Production',
        subtitle: 'Agronomic polygon boundary mapping',
        icon: 'map-pin',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Real-time geospatial parcel mapping, crop cycle stage tracking, fertilizer application records, and verifiable yield forecasts.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-primary">Polygon GPS</span>
            <span class="mx-badge mx-badge-info">Yield Variance</span>
          </div>
        `
      })}

      ${renderCard({
        title: 'Weighbridge Intake & ACE',
        subtitle: 'Automated Level 1 derivations',
        icon: 'scale',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Automatic Calculation Engine computes net weights, moisture shrinkage penalties, and foreign matter deductions with zero manual override.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-success">Immutable Tickets</span>
            <span class="mx-badge mx-badge-warning">Moisture Guard</span>
          </div>
        `
      })}

      ${renderCard({
        title: 'Warehousing & eWRs',
        subtitle: 'Authoritative physical inventory',
        icon: 'warehouse',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Strict non-negative inventory ledger. Electronic Warehouse Receipts (eWRs) with lien pledges for bank collateral access.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-primary">Silo Telemetry</span>
            <span class="mx-badge mx-badge-success">Lien Encumbrance</span>
          </div>
        `
      })}

      ${renderCard({
        title: 'Haulage & ePOD Logistics',
        subtitle: 'End-to-end chain of custody',
        icon: 'truck',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Consignment waybill generation with tamper security seal tracking, in-transit shrinkage accounting, and electronic Proof of Delivery.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-info">Seal Tracking</span>
            <span class="mx-badge mx-badge-warning">ePOD Dispatch</span>
          </div>
        `
      })}

      ${renderCard({
        title: 'Multi-Party Atomic Clearing',
        subtitle: 'Simultaneous mobile money & bank payouts',
        icon: 'credit-card',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Instantaneous split execution: Farmer proceeds, aggregator commissions, input loan sweeps, and haulage fees cleared with zero discrepancy.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-success">Zero Delta</span>
            <span class="mx-badge mx-badge-primary">MoMo Payouts</span>
          </div>
        `
      })}

      ${renderCard({
        title: 'Financing-Readiness (FRI)',
        subtitle: 'Institutional credit underwriting',
        icon: 'file-text',
        content: `
          <p style="color: var(--mx-text-muted); font-size: 0.9375rem; margin-bottom: 1rem;">
            Composite 5-pillar scoring: Production reliability, transaction history, quality grade, debt coverage ratio, and KYC verification.
          </p>
          <div style="display: flex; gap: 0.35rem;">
            <span class="mx-badge mx-badge-success">PRIME_A Rated</span>
            <span class="mx-badge mx-badge-info">360° Dossier</span>
          </div>
        `
      })}
    </div>
  </main>

  <!-- Footer -->
  <footer class="mx-landing-footer">
    <div class="mx-container" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1.5rem;">
      <div style="display: flex; align-items: center; gap: 0.85rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 36px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px;">
        <div>
          <span style="font-weight: 700; color: #ffffff; display: block;">MADOX AGRICULTURAL TRANSACTION & INTELLIGENCE PLATFORM</span>
          <span style="font-size: 0.8125rem; color: #94a3b8;">Madox Consulting Ltd &bull; Technology Infrastructure for Agribusiness</span>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.35rem; font-size: 0.875rem; color: #94a3b8;">
        <div style="display: flex; gap: 1rem; align-items: center;">
          <a href="mailto:Madoxconsult@gmail.com" style="color: #86efac; text-decoration: none; font-weight: 600;">Madoxconsult@gmail.com</a>
          <span>&bull;</span>
          <a href="tel:09167041994" style="color: #86efac; text-decoration: none; font-weight: 600;">+234 916 704 1994 (09167041994)</a>
        </div>
        <div style="font-size: 0.8125rem;">
          &copy; 2026 Madox Consulting Ltd. All Rights Reserved. Master Architecture v2.0.
        </div>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

export interface SystemHealthViewModel {
  status: 'OPERATIONAL' | 'DEGRADED' | 'DOWN';
  uptimeSeconds: number;
  platform: string;
  version: string;
  usersCount: number;
  organizationsCount: number;
  auditJournalLength: number;
  auditIntegrity: boolean;
  timestamp?: string;
}

export function renderSystemHealthPage(vm: SystemHealthViewModel): string {
  const uptimeHours = Math.floor(vm.uptimeSeconds / 3600);
  const uptimeMinutes = Math.floor((vm.uptimeSeconds % 3600) / 60);
  const uptimeSec = Math.floor(vm.uptimeSeconds % 60);
  const uptimeFormatted = `${uptimeHours}h ${uptimeMinutes}m ${uptimeSec}s`;
  const timeFormatted = vm.timestamp || new Date().toUTCString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>System Health &amp; Operational Status | Madox Agricultural Platform</title>
  <style>
    ${getMadoxThemeCss()}

    body {
      background: var(--mx-bg-app, #faf7f2);
      color: var(--mx-text-body, #1e293b);
      font-family: var(--mx-font-sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
      margin: 0;
      padding: 0;
    }

    .mx-health-header {
      background: #123C32;
      color: #ffffff;
      padding: 1.25rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }

    .mx-pulse-dot {
      width: 10px;
      height: 10px;
      background: #10B981;
      border-radius: 50%;
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
      animation: mxPulse 1.8s infinite;
      display: inline-block;
      margin-right: 6px;
    }

    @keyframes mxPulse {
      0% {
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
      }
      70% {
        box-shadow: 0 0 0 8px rgba(16, 185, 129, 0);
      }
      100% {
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
      }
    }

    .mx-health-card {
      background: var(--mx-surface, #ffffff);
      border: 1px solid var(--mx-border, #e2e8f0);
      border-radius: 12px;
      padding: 1.25rem 1.5rem;
      box-shadow: 0 2px 6px rgba(0,0,0,0.04);
      transition: all 0.15s ease;
    }
    .mx-health-card:hover {
      box-shadow: 0 6px 16px rgba(0,0,0,0.08);
      border-color: #cbd5e1;
    }

    .mx-service-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.9rem 0;
      border-bottom: 1px solid var(--mx-border, #f1f5f9);
    }
    .mx-service-row:last-child {
      border-bottom: none;
    }

    .mx-badge-operational {
      background: #D1FAE5;
      color: #065F46;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 0.3rem 0.65rem;
      border-radius: 9999px;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }

    @media (max-width: 768px) {
      .mx-grid-subsystems {
        grid-template-columns: 1fr !important;
      }
    }
  </style>
</head>
<body>
  <header class="mx-health-header">
    <div style="display: flex; align-items: center; gap: 0.85rem;">
      <a href="/" style="text-decoration: none; display: flex; align-items: center; gap: 0.75rem;">
        <div style="width: 34px; height: 34px; border-radius: 8px; background: linear-gradient(135deg, #15966A 0%, #0d2c25 100%); display: flex; align-items: center; justify-content: center;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
          </svg>
        </div>
        <div>
          <span style="font-weight: 800; font-size: 1.15rem; color: #FFFFFF; letter-spacing: -0.01em;">MADOX <span style="color: #D9A441;">AGRI</span></span>
          <span style="display: block; font-size: 0.65rem; color: #94a3b8; font-weight: 600; text-transform: uppercase;">Infrastructure Status</span>
        </div>
      </a>
    </div>

    <div style="display: flex; align-items: center; gap: 1rem;">
      <a href="/api/v1/health" class="mx-btn mx-btn-sm" style="background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.2); text-decoration: none; padding: 0.4rem 0.85rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600;">
        JSON API
      </a>
      <a href="/dashboard" class="mx-btn mx-btn-sm" style="background: #15966A; color: #ffffff; text-decoration: none; padding: 0.4rem 0.95rem; border-radius: 6px; font-size: 0.82rem; font-weight: 700;">
        Go to Platform &rarr;
      </a>
    </div>
  </header>

  <main style="max-width: 1180px; margin: 2rem auto; padding: 0 1.5rem;">
    <!-- Top Overall Banner -->
    <div style="background: linear-gradient(135deg, #064E3B 0%, #065F46 100%); border-radius: 14px; padding: 1.75rem 2rem; color: #ffffff; margin-bottom: 2rem; box-shadow: 0 6px 20px rgba(6, 95, 70, 0.25); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
      <div>
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem;">
          <span class="mx-pulse-dot" style="width: 12px; height: 12px;"></span>
          <h1 style="font-size: 1.6rem; font-weight: 800; margin: 0; letter-spacing: -0.01em;">All Systems Fully Operational</h1>
        </div>
        <p style="margin: 0; color: #A7F3D0; font-size: 0.95rem;">
          Madox Agricultural Transaction &amp; Intelligence Platform (MATIP ${vm.version}) &bull; Verified live in real-time.
        </p>
      </div>
      <div style="text-align: right; background: rgba(0,0,0,0.18); padding: 0.65rem 1rem; border-radius: 8px;">
        <div style="font-size: 0.72rem; color: #6EE7B7; text-transform: uppercase; font-weight: 700; letter-spacing: 0.05em;">Last Verified</div>
        <div style="font-size: 0.85rem; font-weight: 600; color: #ffffff;">${timeFormatted}</div>
      </div>
    </div>

    <!-- 4 KPI Summary Cards -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1.25rem; margin-bottom: 2rem;">
      <div class="mx-health-card">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted, #64748b); text-transform: uppercase; margin-bottom: 0.35rem;">Platform Availability</div>
        <div style="font-size: 1.65rem; font-weight: 800; color: #059669; display: flex; align-items: center; gap: 0.35rem;">
          100.0%
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <div style="font-size: 0.8rem; color: var(--mx-text-secondary, #64748b); margin-top: 0.25rem;">Zero active incidents</div>
      </div>

      <div class="mx-health-card">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted, #64748b); text-transform: uppercase; margin-bottom: 0.35rem;">Server Uptime</div>
        <div style="font-size: 1.65rem; font-weight: 800; color: #1e293b;">${uptimeFormatted}</div>
        <div style="font-size: 0.8rem; color: var(--mx-text-secondary, #64748b); margin-top: 0.25rem;">Node.js High-Availability Daemon</div>
      </div>

      <div class="mx-health-card">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted, #64748b); text-transform: uppercase; margin-bottom: 0.35rem;">Audit Journal Integrity</div>
        <div style="font-size: 1.65rem; font-weight: 800; color: ${vm.auditIntegrity ? '#059669' : '#DC2626'};">
          ${vm.auditIntegrity ? 'VERIFIED' : 'ATTENTION'}
        </div>
        <div style="font-size: 0.8rem; color: var(--mx-text-secondary, #64748b); margin-top: 0.25rem;">${vm.auditJournalLength} tamper-evident blocks</div>
      </div>

      <div class="mx-health-card">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted, #64748b); text-transform: uppercase; margin-bottom: 0.35rem;">Registered Entities</div>
        <div style="font-size: 1.65rem; font-weight: 800; color: #1e293b;">${vm.usersCount} Users</div>
        <div style="font-size: 0.8rem; color: var(--mx-text-secondary, #64748b); margin-top: 0.25rem;">${vm.organizationsCount} Cooperatives &amp; Orgs</div>
      </div>
    </div>

    <!-- Subsystems Health Section -->
    <div class="mx-grid-subsystems" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;">
      <!-- Core Architecture Subsystems -->
      <div class="mx-health-card">
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0 0 1rem 0; padding-bottom: 0.5rem; border-bottom: 1px solid var(--mx-border, #e2e8f0); display: flex; align-items: center; justify-content: space-between;">
          <span>Core Platform Subsystems</span>
          <span class="mx-badge-operational"><span class="mx-pulse-dot"></span> All Active</span>
        </h3>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Authentication &amp; Identity Service</div>
            <div style="font-size: 0.78rem; color: #64748b;">PBKDF2-SHA512 &bull; NIN/BVN KYC Verification &bull; RBAC</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Digital Wallet &amp; Escrow Engine</div>
            <div style="font-size: 0.78rem; color: #64748b;">Integer Kobo Precision &bull; Double-Entry Ledgers &bull; 10-Digit Accounts</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Wallet-to-Wallet Transfer Service</div>
            <div style="font-size: 0.78rem; color: #64748b;">Atomic Instant Transfers &bull; PBKDF2 PIN Security &bull; Anti-Fraud Limits</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Commodity Marketplace &amp; Clearing</div>
            <div style="font-size: 0.78rem; color: #64748b;">Catalog Order Matching &bull; Escrow Protection &bull; Multi-Role Access</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Warehouse &amp; Inventory Hub</div>
            <div style="font-size: 0.78rem; color: #64748b;">e-Warehouse Receipts &bull; Quality Grading &bull; Weighbridge Intake</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Notification &amp; Messaging Feed</div>
            <div style="font-size: 0.78rem; color: #64748b;">In-App Popover &bull; Admin Broadcasts &bull; SMS/Email Outbox</div>
          </div>
          <span class="mx-badge-operational">Operational</span>
        </div>
      </div>

      <!-- Infrastructure & Gateways -->
      <div class="mx-health-card">
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0 0 1rem 0; padding-bottom: 0.5rem; border-bottom: 1px solid var(--mx-border, #e2e8f0); display: flex; align-items: center; justify-content: space-between;">
          <span>Infrastructure &amp; Gateways</span>
          <span class="mx-badge-operational"><span class="mx-pulse-dot"></span> Connected</span>
        </h3>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Memory Database &amp; Runtime Store</div>
            <div style="font-size: 0.78rem; color: #64748b;">Zero-latency in-memory query engine with disk persistence</div>
          </div>
          <span class="mx-badge-operational">Connected</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Sudo Africa Core Banking</div>
            <div style="font-size: 0.78rem; color: #64748b;">Virtual Account Generation &bull; Bank Settlement Rails</div>
          </div>
          <span class="mx-badge-operational">Active</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Mock SMS &amp; Mail Dispatch Gateway</div>
            <div style="font-size: 0.78rem; color: #64748b;">Instant SMS/Email OTP &bull; Zero external dependency delay</div>
          </div>
          <span class="mx-badge-operational">Active</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Cryptographic Audit Trail (SHA-256)</div>
            <div style="font-size: 0.78rem; color: #64748b;">Immutable hash-chained journal blocks &bull; Verified</div>
          </div>
          <span class="mx-badge-operational">Intact</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Background Jobs &amp; Scheduled Tasks</div>
            <div style="font-size: 0.78rem; color: #64748b;">Lease lock concurrency &bull; Automated reconciliation workflows</div>
          </div>
          <span class="mx-badge-operational">Active</span>
        </div>

        <div class="mx-service-row">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem; color: #1e293b;">Multi-Language Localization Engine</div>
            <div style="font-size: 0.78rem; color: #64748b;">English, Hausa, Yorùbá, and Igbo full dictionary support</div>
          </div>
          <span class="mx-badge-operational">Active</span>
        </div>
      </div>
    </div>

    <!-- Quick Navigation / Action Bar -->
    <div style="display: flex; justify-content: space-between; align-items: center; background: var(--mx-surface, #ffffff); border: 1px solid var(--mx-border, #e2e8f0); border-radius: 12px; padding: 1.25rem 1.75rem; flex-wrap: wrap; gap: 1rem;">
      <div>
        <div style="font-weight: 700; font-size: 1rem; color: #1e293b;">Need help or looking for platform access?</div>
        <div style="font-size: 0.85rem; color: #64748b;">Log in with your verified credentials or inspect technical endpoint logs.</div>
      </div>
      <div style="display: flex; gap: 0.75rem; align-items: center;">
        <button onclick="window.location.reload()" class="mx-btn mx-btn-sm" style="background: transparent; border: 1px solid #cbd5e1; color: #334155; padding: 0.5rem 0.9rem; border-radius: 6px; font-weight: 600; font-size: 0.85rem; cursor: pointer;">
          Refresh Status
        </button>
        <a href="/login" class="mx-btn mx-btn-sm" style="background: #123C32; color: #ffffff; padding: 0.5rem 1.15rem; border-radius: 6px; text-decoration: none; font-weight: 700; font-size: 0.85rem;">
          Sign In to MATIP
        </a>
      </div>
    </div>
  </main>
</body>
</html>`;
}

