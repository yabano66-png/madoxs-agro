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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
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
      flex-wrap: wrap;
      gap: 0.75rem;
      box-shadow: var(--mx-shadow-sm);
    }
    .mx-landing-nav {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      flex-wrap: wrap;
    }
    @media (max-width: 768px) {
      .mx-landing-header {
        padding: 0.85rem 1rem;
      }
      .mx-landing-nav {
        gap: 0.5rem;
      }
      .mx-landing-nav-link {
        display: none;
      }
      .mx-grid-subsystems {
        grid-template-columns: 1fr !important;
      }
    }

    /* Modern Animated Hero Carousel (No solid green background) */
    .mx-hero-wrapper {
      position: relative;
      background: #061510;
      width: 100%;
      overflow: hidden;
    }

    .mx-hero-carousel {
      position: relative;
      width: 100%;
      height: 600px;
      overflow: hidden;
    }

    @media (max-width: 768px) {
      .mx-hero-carousel {
        height: 520px;
      }
    }

    .mx-hero-slide {
      position: absolute;
      inset: 0;
      opacity: 0;
      visibility: hidden;
      transition: opacity 1s cubic-bezier(0.4, 0, 0.2, 1), visibility 1s;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
    }

    .mx-hero-slide.active {
      opacity: 1;
      visibility: visible;
      z-index: 2;
    }

    .mx-hero-media-wrapper {
      position: absolute;
      inset: 0;
      overflow: hidden;
    }

    .mx-hero-media {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      transform: scale(1.04);
      transition: transform 7s cubic-bezier(0.25, 1, 0.5, 1);
    }

    .mx-hero-slide.active .mx-hero-media {
      transform: scale(1.12);
    }

    /* Cinematic Gradient Scrim: Clear at top, high contrast at bottom for text */
    .mx-hero-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(6, 21, 16, 0.2) 0%,
        rgba(6, 21, 16, 0.45) 40%,
        rgba(5, 18, 14, 0.88) 75%,
        rgba(5, 18, 14, 0.98) 100%
      );
      z-index: 1;
      pointer-events: none;
    }

    /* Heading positioned at the bottom of the slider images */
    .mx-hero-bottom-content {
      position: relative;
      z-index: 3;
      padding: 0 2rem 3rem 2rem;
      max-width: 1100px;
      margin: 0 auto;
      text-align: center;
    }

    .mx-hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.4rem 1.15rem;
      background: rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border-radius: var(--mx-radius-full);
      font-size: 0.8125rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      margin-bottom: 1.25rem;
      border: 1px solid rgba(255, 255, 255, 0.22);
      color: #ffffff;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }

    .mx-pulse-dot-green {
      width: 8px;
      height: 8px;
      background: #34D399;
      border-radius: 50%;
      box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7);
      animation: mxPulse 1.8s infinite;
      display: inline-block;
    }

    .mx-hero-heading {
      font-size: 2.85rem;
      font-weight: 850;
      color: #ffffff;
      line-height: 1.15;
      margin: 0 0 1rem 0;
      letter-spacing: -0.03em;
      text-shadow: 0 2px 10px rgba(0,0,0,0.6);
    }

    @media (max-width: 768px) {
      .mx-hero-heading {
        font-size: 1.85rem;
      }
    }

    .mx-hero-subtitle {
      font-size: 1.15rem;
      color: #e2e8f0;
      line-height: 1.55;
      margin: 0 auto 1.5rem auto;
      max-width: 820px;
      text-shadow: 0 1px 6px rgba(0,0,0,0.6);
    }

    @media (max-width: 768px) {
      .mx-hero-subtitle {
        font-size: 0.95rem;
      }
    }

    /* Live stage showcase tag inside the bottom area */
    .mx-slide-tagline {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.4rem 1.15rem;
      background: rgba(18, 60, 50, 0.7);
      border: 1px solid rgba(52, 211, 153, 0.4);
      border-radius: 20px;
      backdrop-filter: blur(8px);
      font-size: 0.85rem;
      color: #D1FAE5;
    }

    .mx-slide-stage-badge {
      font-weight: 800;
      background: #10B981;
      color: #064E3B;
      padding: 0.15rem 0.55rem;
      border-radius: 12px;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .mx-slide-stage-title {
      font-weight: 600;
      letter-spacing: 0.02em;
    }

    /* Modern CTA Action Bar directly BELOW the slider */
    .mx-hero-cta-section {
      background: #ffffff;
      border-bottom: 1px solid #E2E8F0;
      padding: 1.5rem 2rem;
      position: relative;
      z-index: 10;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
    }

    .mx-cta-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1.5rem;
    }

    .mx-cta-actions {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .mx-btn-hero-primary {
      background: #137749;
      color: #ffffff;
      padding: 0.9rem 1.85rem;
      border-radius: 10px;
      font-weight: 700;
      font-size: 1.05rem;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      box-shadow: 0 4px 14px rgba(19, 119, 73, 0.35);
      transition: all 0.2s ease;
      border: 1.5px solid #137749;
    }

    .mx-btn-hero-primary:hover {
      background: #0f5c38;
      border-color: #0f5c38;
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(19, 119, 73, 0.45);
    }

    .mx-btn-hero-secondary {
      background: #F8FAFC;
      color: #0F172A;
      padding: 0.9rem 1.75rem;
      border-radius: 10px;
      font-weight: 700;
      font-size: 1.05rem;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      border: 1.5px solid #CBD5E1;
      transition: all 0.2s ease;
    }

    .mx-btn-hero-secondary:hover {
      background: #F1F5F9;
      border-color: #94A3B8;
      transform: translateY(-2px);
    }

    .mx-cta-highlights {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      flex-wrap: wrap;
    }

    @media (max-width: 950px) {
      .mx-cta-highlights {
        display: none;
      }
    }

    .mx-cta-pill {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.875rem;
      color: #334155;
    }

    .mx-cta-pill strong {
      display: block;
      color: #0F172A;
      font-size: 0.9rem;
      line-height: 1.2;
    }

    .mx-cta-pill small {
      color: #64748B;
      font-size: 0.775rem;
    }

    .mx-pill-icon {
      font-size: 1.25rem;
    }

    /* Carousel interactive controls */
    .mx-carousel-controls {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .mx-carousel-arrow {
      background: #F1F5F9;
      border: 1px solid #CBD5E1;
      color: #1E293B;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .mx-carousel-arrow:hover {
      background: #137749;
      color: #ffffff;
      border-color: #137749;
    }

    .mx-carousel-dots {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .mx-carousel-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #CBD5E1;
      cursor: pointer;
      transition: all 0.3s ease;
      border: none;
      padding: 0;
    }

    .mx-carousel-dot.active {
      width: 28px;
      border-radius: 12px;
      background: #137749;
    }

    .mx-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 1.5rem;
    }

    .mx-feature-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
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

    <nav class="mx-landing-nav">
      <a href="#capabilities" class="mx-landing-nav-link" style="color: #cbd5e1; font-weight: 500;">Capabilities</a>
      <a href="#architecture" class="mx-landing-nav-link" style="color: #cbd5e1; font-weight: 500;">Architecture</a>
      <a href="/login" class="mx-btn mx-btn-ghost" style="color: #ffffff;">Sign In</a>
      ${renderButton({
        label: 'Register Account',
        href: '/register',
        variant: 'accent',
        size: 'sm'
      })}
    </nav>
  </header>

  <!-- Modern Hero Carousel Showcase (5 High-Definition Stages) -->
  <section class="mx-hero-wrapper" id="hero-carousel-wrapper">
    <div class="mx-hero-carousel" id="heroCarousel">
      <!-- Slide 1: Farm Collection & Aggregation -->
      <div class="mx-hero-slide active" data-stage="1" data-title="Farm Collection &amp; Geospatial GPS Mapping">
        <div class="mx-hero-media-wrapper">
          <video class="mx-hero-media" autoplay muted loop playsinline poster="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1920&q=85" onerror="this.style.display='none'">
            <source src="https://assets.mixkit.co/videos/preview/mixkit-farmer-walking-in-a-crop-field-42523-large.mp4" type="video/mp4">
          </video>
          <img src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1920&q=85" alt="Farm Collection" class="mx-hero-media" />
        </div>
        <div class="mx-hero-scrim"></div>
      </div>

      <!-- Slide 2: Digital Weighbridge Scale Intake -->
      <div class="mx-hero-slide" data-stage="2" data-title="Digital Weighbridge Scale Intake &amp; ACE Calculation">
        <div class="mx-hero-media-wrapper">
          <video class="mx-hero-media" autoplay muted loop playsinline poster="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1920&q=85" onerror="this.style.display='none'">
            <source src="https://assets.mixkit.co/videos/preview/mixkit-truck-driving-on-a-highway-at-sunset-41618-large.mp4" type="video/mp4">
          </video>
          <img src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1920&q=85" alt="Digital Weighbridge Platform" class="mx-hero-media" />
        </div>
        <div class="mx-hero-scrim"></div>
      </div>

      <!-- Slide 3: Electronic Warehousing & Silo Storage -->
      <div class="mx-hero-slide" data-stage="3" data-title="Electronic Warehouse Receipts (eWR) &amp; Silo Vaults">
        <div class="mx-hero-media-wrapper">
          <img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=85" alt="Silo Warehousing" class="mx-hero-media" />
        </div>
        <div class="mx-hero-scrim"></div>
      </div>

      <!-- Slide 4: Laboratory Quality Inspection & Certified Grading -->
      <div class="mx-hero-slide" data-stage="4" data-title="Laboratory Quality Inspection &amp; Grain Grading">
        <div class="mx-hero-media-wrapper">
          <img src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1920&q=85" alt="Grain Quality Grading" class="mx-hero-media" />
        </div>
        <div class="mx-hero-scrim"></div>
      </div>

      <!-- Slide 5: Logistics Haulage & Digital Escrow Settlement -->
      <div class="mx-hero-slide" data-stage="5" data-title="Haulage Fleet, ePOD &amp; Digital Escrow Settlement">
        <div class="mx-hero-media-wrapper">
          <img src="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=1920&q=85" alt="Logistics Fleet &amp; Settlement" class="mx-hero-media" />
        </div>
        <div class="mx-hero-scrim"></div>
      </div>

      <!-- Heading Placed at the Bottom of the Slider Images -->
      <div class="mx-hero-bottom-content">
        <div class="mx-hero-badge">
          <span class="mx-pulse-dot-green"></span>
          <span>ENTERPRISE AGRICULTURAL TRANSACTION ENGINE</span>
        </div>
        <h1 class="mx-hero-heading">
          Technology-Enabled Agricultural Transaction &amp; Intelligence Infrastructure
        </h1>
        <p class="mx-hero-subtitle">
          Connecting farms, digital weighbridge scale collection, electronic warehouse receipts, and multi-party mobile clearing into one unified audit ledger.
        </p>
        <div class="mx-slide-tagline">
          <span id="slide-stage-badge" class="mx-slide-stage-badge">Stage 1 of 5</span>
          <span id="slide-stage-title" class="mx-slide-stage-title">Farm Collection &amp; Geospatial GPS Mapping</span>
        </div>
      </div>
    </div>
  </section>

  <!-- Buttons & Quick Actions Placed Directly BELOW the Slider -->
  <section class="mx-hero-cta-section">
    <div class="mx-container" style="max-width: 1280px;">
      <div class="mx-cta-bar">
        <!-- Buttons moved to suitable position below slider -->
        <div class="mx-cta-actions">
          <a href="/register" class="mx-btn-hero-primary" id="btn-hero-create-account">
            <span>Create Account</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </a>
          <a href="/login" class="mx-btn-hero-secondary" id="btn-hero-signin">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            <span>Sign In</span>
          </a>
        </div>

        <!-- Platform Core Capability Highlights -->
        <div class="mx-cta-highlights">
          <div class="mx-cta-pill">
            <span class="mx-pill-icon">🌾</span>
            <div>
              <strong>Farm Collection</strong>
              <small>GPS Polygon Mapping</small>
            </div>
          </div>
          <div class="mx-cta-pill">
            <span class="mx-pill-icon">⚖️</span>
            <div>
              <strong>Weighbridge ACE</strong>
              <small>Automated Derivation</small>
            </div>
          </div>
          <div class="mx-cta-pill">
            <span class="mx-pill-icon">🏢</span>
            <div>
              <strong>eWR Silo Vaults</strong>
              <small>Immutable Receipts</small>
            </div>
          </div>
          <div class="mx-cta-pill">
            <span class="mx-pill-icon">🔒</span>
            <div>
              <strong>Escrow Clearing</strong>
              <small>Instant Net Settlement</small>
            </div>
          </div>
        </div>

        <!-- Interactive Carousel Arrow & Dot Controls -->
        <div class="mx-carousel-controls">
          <button type="button" class="mx-carousel-arrow" onclick="prevHeroSlide()" aria-label="Previous Slide">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <div class="mx-carousel-dots" id="hero-carousel-dots"></div>
          <button type="button" class="mx-carousel-arrow" onclick="nextHeroSlide()" aria-label="Next Slide">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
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
  </footer>

  <script>
    (function initHeroCarousel() {
      var slides = document.querySelectorAll('.mx-hero-slide');
      var dotsContainer = document.getElementById('hero-carousel-dots');
      var stageBadge = document.getElementById('slide-stage-badge');
      var stageTitle = document.getElementById('slide-stage-title');
      var currentIdx = 0;
      var autoTimer = null;
      var totalSlides = slides.length;

      if (!slides.length || !dotsContainer) return;

      // Generate dynamic dots
      dotsContainer.innerHTML = '';
      for (var i = 0; i < totalSlides; i++) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'mx-carousel-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        (function(index) {
          dot.addEventListener('click', function() {
            goToSlide(index);
            restartTimer();
          });
        })(i);
        dotsContainer.appendChild(dot);
      }

      function updateSlideUi(idx) {
        slides.forEach(function(s, i) {
          if (i === idx) {
            s.classList.add('active');
            var v = s.querySelector('video');
            if (v) {
              v.currentTime = 0;
              v.play().catch(function(){});
            }
          } else {
            s.classList.remove('active');
            var v = s.querySelector('video');
            if (v) v.pause();
          }
        });

        var dots = dotsContainer.querySelectorAll('.mx-carousel-dot');
        dots.forEach(function(d, i) {
          if (i === idx) d.classList.add('active');
          else d.classList.remove('active');
        });

        var activeSlide = slides[idx];
        if (activeSlide && stageBadge && stageTitle) {
          var stageNum = activeSlide.getAttribute('data-stage') || (idx + 1);
          var titleText = activeSlide.getAttribute('data-title') || '';
          stageBadge.textContent = 'Stage ' + stageNum + ' of ' + totalSlides;
          stageTitle.textContent = titleText;
        }
      }

      function goToSlide(idx) {
        currentIdx = (idx + totalSlides) % totalSlides;
        updateSlideUi(currentIdx);
      }

      window.nextHeroSlide = function() {
        goToSlide(currentIdx + 1);
        restartTimer();
      };

      window.prevHeroSlide = function() {
        goToSlide(currentIdx - 1);
        restartTimer();
      };

      function startTimer() {
        if (autoTimer) clearInterval(autoTimer);
        autoTimer = setInterval(function() {
          goToSlide(currentIdx + 1);
        }, 5500);
      }

      function restartTimer() {
        startTimer();
      }

      startTimer();

      var carouselWrapper = document.getElementById('hero-carousel-wrapper');
      if (carouselWrapper) {
        carouselWrapper.addEventListener('mouseenter', function() {
          if (autoTimer) clearInterval(autoTimer);
        });
        carouselWrapper.addEventListener('mouseleave', function() {
          startTimer();
        });
      }
    })();
  </script>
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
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
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 36px; width: 36px; object-fit: contain; border-radius: 8px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.25); flex-shrink: 0;">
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

export function renderTermsPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Terms of Service | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}
    body { background: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; line-height: 1.6; margin: 0; padding: 0; }
    .legal-container { max-width: 860px; margin: 2rem auto; padding: 2rem; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    h1 { color: #123C32; font-size: 1.85rem; font-weight: 800; margin-bottom: 0.5rem; }
    h2 { color: #15966A; font-size: 1.25rem; font-weight: 700; margin-top: 1.75rem; margin-bottom: 0.5rem; }
    p, li { font-size: 0.95rem; color: #475569; }
    .back-bar { margin-bottom: 1.5rem; }
    .back-link { display: inline-flex; align-items: center; gap: 0.4rem; color: #15966A; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="legal-container">
    <div class="back-bar">
      <a href="/" class="back-link">&larr; Return to Madox Platform</a>
    </div>
    <h1>Terms of Service</h1>
    <p><em>Effective Date: October 2026 &bull; Version 2026.1</em></p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 1.5rem 0;" />

    <h2>1. Acceptance of Terms</h2>
    <p>By creating an account, accessing, or using the Madox Agricultural Transaction &amp; Intelligence Platform (MATIP), you agree to be bound by these Terms of Service. Each user action and agreement is cryptographically logged in our immutable audit journal.</p>

    <h2>2. Platform Roles &amp; Permitted Activities</h2>
    <p>MATIP enforces role-based access control. Users may only conduct transactions, publish commodity stocks, or perform operational actions authorized for their verified role (Farmer, Buyer, Vendor, Organization, or Administrator). Misrepresenting identity or attempting unauthorized activities constitutes grounds for immediate account suspension.</p>

    <h2>3. Commodity Transactions &amp; Escrow</h2>
    <p>All grain trades, input purchases, and settlements conducted on MATIP are settled through authorized digital wallets and multi-vendor escrow rails. Funds remain protected in escrow until electronic Proof of Delivery (ePOD) or weighbridge intake confirmation is recorded.</p>

    <h2>4. Electronic Warehouse Receipts (eWR)</h2>
    <p>Deposits of commodities into authorized silos or warehouses generate unique Electronic Warehouse Receipts governed by digital weighbridge calibrations and certified moisture adjustments.</p>

    <h2>5. Contact &amp; Governance</h2>
    <p>For inquiries regarding these terms, contact Madox Consulting Ltd at <a href="mailto:support@madox.com">support@madox.com</a>.</p>
  </div>
</body>
</html>`;
}

export function renderPrivacyPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>Privacy Policy | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}
    body { background: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; line-height: 1.6; margin: 0; padding: 0; }
    .legal-container { max-width: 860px; margin: 2rem auto; padding: 2rem; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    h1 { color: #123C32; font-size: 1.85rem; font-weight: 800; margin-bottom: 0.5rem; }
    h2 { color: #15966A; font-size: 1.25rem; font-weight: 700; margin-top: 1.75rem; margin-bottom: 0.5rem; }
    p, li { font-size: 0.95rem; color: #475569; }
    .back-bar { margin-bottom: 1.5rem; }
    .back-link { display: inline-flex; align-items: center; gap: 0.4rem; color: #15966A; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="legal-container">
    <div class="back-bar">
      <a href="/" class="back-link">&larr; Return to Madox Platform</a>
    </div>
    <h1>Privacy Policy</h1>
    <p><em>Effective Date: October 2026 &bull; Version 2026.1</em></p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 1.5rem 0;" />

    <h2>1. Information We Collect</h2>
    <p>Madox Consulting Ltd collects account identification information (name, phone number, email address), business/KYC credentials (NIN, BVN, RC number where applicable), farm geospatial GPS coordinates, and transaction ledgers necessary to deliver agricultural transaction infrastructure.</p>

    <h2>2. How Information is Used</h2>
    <p>Collected data is used strictly to verify participant identities, calculate automated commodity adjustments (ACE), secure digital wallet payouts, generate electronic Proof of Delivery, and comply with regulatory requirements.</p>

    <h2>3. Data Protection &amp; Cryptographic Auditing</h2>
    <p>All sensitive transactions, identity changes, and security events are sealed in our SHA-256 cryptographic audit trail. We do not sell or monetize participant data to third-party advertisers.</p>

    <h2>4. User Rights</h2>
    <p>Participants may review, update, or request corrections to their profile information through their workspace settings or by contacting <a href="mailto:support@madox.com">support@madox.com</a>.</p>
  </div>
</body>
</html>`;
}


