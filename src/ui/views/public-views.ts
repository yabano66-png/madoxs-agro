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
  <meta name="theme-color" content="#143d2b">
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
      background: linear-gradient(135deg, #0d281c 0%, #143d2b 60%, #1b5439 100%);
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
      background: radial-gradient(circle, rgba(56, 161, 105, 0.15) 0%, transparent 70%);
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
      background-color: #0d281c;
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
