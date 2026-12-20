/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Enterprise Authentication UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements high-trust, responsive split-screen authentication:
 * - Brand & value-chain trust showcase on left
 * - Accessible, high-contrast security form on right
 */

import { renderIcon } from '../icons.ts';
import { getMadoxThemeCss } from '../theme-css.ts';
import { renderInput, renderPasswordInput, renderSelect, renderOtpInputs } from '../components/forms.ts';
import { renderButton } from '../components/buttons.ts';
import { renderAlert } from '../components/feedback.ts';
import { escapeHtml } from '../components/shell.ts';
import { COUNTRIES_DATA } from '../../data/countries-data.ts';
import { getMadoxI18nScript } from '../i18n.ts';
import type { AuthSlideImage, SlideCategory } from '../../types/slideshow.ts';

const DEFAULT_AUTH_SLIDES: AuthSlideImage[] = [
  {
    id: 'slide_farmer_1',
    category: 'farmer',
    title: 'Dedicated Empowered Farmers',
    subtitle: 'Connecting smallholders and commercial producers with verified off-takers, guaranteed payments, and fair commodity pricing.',
    imageUrl: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80',
    order: 1,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  },
  {
    id: 'slide_farm_1',
    category: 'farm',
    title: 'Verified Farmland & Land Parcels',
    subtitle: 'GIS-mapped agricultural clusters, soil fertility classification, and seasonal harvest projections backed by verifiable coordinates.',
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
    order: 2,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  },
  {
    id: 'slide_seed_1',
    category: 'seed',
    title: 'Certified High-Yield Seeds',
    subtitle: 'Laboratory-tested, drought-resistant certified seed varieties tracked from breeder research stations straight to field distribution.',
    imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=80',
    order: 3,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  },
  {
    id: 'slide_fertilizer_1',
    category: 'fertilizer',
    title: 'Soil Nutrition & Quality Fertilizers',
    subtitle: 'Authentic NPK, urea blends, and organic soil enrichment inputs verified against counterfeiting with cryptographic traceability.',
    imageUrl: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=1200&q=80',
    order: 4,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  },
  {
    id: 'slide_plants_1',
    category: 'plants',
    title: 'Healthy Crop Growth & Thriving Plants',
    subtitle: 'Continuous agronomy monitoring, disease alerts, moisture tracking, and precision yield optimization from sprouting to harvest.',
    imageUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=80',
    order: 5,
    isActive: true,
    createdAt: '',
    updatedAt: ''
  }
];

function getCategoryBadgeLabel(cat: SlideCategory): string {
  switch (cat) {
    case 'farmer': return '👨‍🌾 Farmers';
    case 'farm': return '🚜 Farmland';
    case 'seed': return '🌾 Certified Seeds';
    case 'fertilizer': return '🧪 Quality Fertilizers';
    case 'plants': return '🌱 Thriving Plants';
    default: return '✨ Showcase';
  }
}

function renderAuthShell(title: string, formCardHtml: string, slides?: AuthSlideImage[]): string {
  const activeSlides = (slides && slides.length > 0)
    ? slides.filter(s => s.isActive)
    : DEFAULT_AUTH_SLIDES;
  const slideList = activeSlides.length > 0 ? activeSlides : DEFAULT_AUTH_SLIDES;

  const slidesHtml = slideList.map((slide, idx) => `
    <div class="mx-slide-item ${idx === 0 ? 'active' : ''}" style="background-image: url('${escapeHtml(slide.imageUrl)}');" data-index="${idx}">
      <div class="mx-slide-top-bar">
        <span class="mx-slide-category-pill">${getCategoryBadgeLabel(slide.category)}</span>
        <span class="mx-slide-counter">${idx + 1} / ${slideList.length}</span>
      </div>
      <div class="mx-slide-caption">
        <h3 class="mx-slide-title">${escapeHtml(slide.title)}</h3>
        <p class="mx-slide-subtitle">${escapeHtml(slide.subtitle)}</p>
      </div>
    </div>
  `).join('');

  const dotsHtml = slideList.map((_, idx) => `
    <button type="button" class="mx-slide-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}" aria-label="Go to slide ${idx + 1}"></button>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>${title} | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    .mx-auth-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 100vh;
      width: 100%;
    }

    .mx-auth-hero {
      background: linear-gradient(135deg, #0c2b24 0%, #123C32 60%, #1c5245 100%);
      color: #ffffff;
      padding: 3.5rem 3.5rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      overflow: hidden;
    }

    .mx-auth-hero::before {
      content: '';
      position: absolute;
      top: -30%;
      right: -20%;
      width: 500px;
      height: 500px;
      background: radial-gradient(circle, rgba(21, 150, 106, 0.2) 0%, transparent 70%);
      border-radius: 50%;
      pointer-events: none;
    }

    /* Slideshow Styles - Expands to cover full hero space */
    .mx-auth-slideshow {
      position: relative;
      width: 100%;
      flex: 1;
      min-height: 480px;
      border-radius: 20px;
      overflow: hidden;
      margin: 1.5rem 0;
      border: 1px solid rgba(255, 255, 255, 0.22);
      box-shadow: 0 20px 45px -10px rgba(0, 0, 0, 0.55);
      background: #09231c;
      outline: none;
      display: flex;
    }

    .mx-slide-item {
      position: absolute;
      inset: 0;
      opacity: 0;
      transform: scale(1.02);
      transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1), transform 0.7s cubic-bezier(0.4, 0, 0.2, 1);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      pointer-events: none;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
    }

    .mx-slide-item.active {
      opacity: 1;
      transform: scale(1);
      pointer-events: auto;
    }

    .mx-slide-item::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(12, 43, 36, 0.3) 0%, rgba(12, 43, 36, 0.05) 30%, rgba(7, 26, 22, 0.95) 100%);
      z-index: 1;
    }

    .mx-slide-top-bar {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
    }

    .mx-slide-category-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(12, 43, 36, 0.85);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: #a7f3d0;
      font-size: 0.85rem;
      font-weight: 700;
      padding: 0.4rem 0.95rem;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .mx-slide-counter {
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(8px);
      color: #e2e8f0;
      font-size: 0.8rem;
      font-weight: 700;
      padding: 0.35rem 0.8rem;
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }

    .mx-slide-caption {
      position: relative;
      z-index: 2;
      padding: 2.5rem 2.25rem 2rem;
      color: #ffffff;
      background: linear-gradient(180deg, transparent 0%, rgba(7, 26, 22, 0.7) 25%, rgba(7, 26, 22, 0.98) 100%);
    }

    .mx-slide-title {
      font-size: 1.85rem;
      font-weight: 800;
      margin: 0 0 0.5rem;
      line-height: 1.25;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
      color: #ffffff;
    }

    .mx-slide-subtitle {
      font-size: 1.05rem;
      color: #d1fae5;
      margin: 0;
      line-height: 1.6;
      text-shadow: 0 1px 5px rgba(0, 0, 0, 0.8);
      max-width: 580px;
    }

    .mx-slide-nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: rgba(12, 43, 36, 0.8);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 5;
      transition: all 0.2s ease;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }

    .mx-slide-nav-btn:hover {
      background: rgba(21, 150, 106, 0.95);
      border-color: #a7f3d0;
      transform: translateY(-50%) scale(1.12);
    }

    .mx-slide-nav-btn.prev {
      left: 1.25rem;
    }

    .mx-slide-nav-btn.next {
      right: 1.25rem;
    }

    .mx-slide-dots {
      position: absolute;
      bottom: 1.25rem;
      right: 2rem;
      display: flex;
      align-items: center;
      gap: 0.55rem;
      z-index: 5;
    }

    .mx-slide-dot {
      width: 10px;
      height: 10px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.4);
      border: none;
      padding: 0;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .mx-slide-dot.active {
      width: 32px;
      background: #10b981;
      box-shadow: 0 0 12px rgba(16, 185, 129, 0.8);
    }

    .mx-auth-container {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2.5rem 1.5rem;
      background-color: var(--mx-bg-app);
    }

    .mx-auth-card {
      max-width: 460px;
      width: 100%;
      background: var(--mx-surface);
      border: 1px solid var(--mx-border);
      border-radius: var(--mx-radius-xl);
      padding: 2.25rem;
      box-shadow: var(--mx-shadow-md);
    }

      @media (max-width: 900px) {
        .mx-auth-layout {
          grid-template-columns: 1fr;
        }
        .mx-auth-hero {
          display: none;
        }
        .mx-auth-mobile-logo {
          display: flex !important;
        }
      }
      @media (max-width: 480px) {
        .mx-auth-container {
          padding: 1.25rem 0.75rem;
        }
        .mx-auth-card {
          padding: 1.35rem 1rem;
          border-radius: var(--mx-radius-lg);
        }
      }
  </style>
</head>
<body>
  <div class="mx-auth-layout">
    <!-- Brand / Trust Column -->
    <div class="mx-auth-hero">
      <div style="display: flex; align-items: center; gap: 0.85rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 44px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 3px; box-shadow: 0 2px 6px rgba(0,0,0,0.2);">
        <div>
          <span style="font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; display: block; color: #ffffff;">MADOX <span>AGRICULTURE</span></span>
          <span style="font-size: 0.75rem; color: #a7f3d0; letter-spacing: 0.05em; text-transform: uppercase;">Madox Consulting Ltd</span>
        </div>
      </div>

      <!-- Revolving Agricultural Slideshow of Farmers, Farm, Seed, Fertilizer, and Plants -->
      <div id="authSlideshow" class="mx-auth-slideshow" aria-label="Madox Agricultural Showcase Carousel">
        ${slidesHtml}

        <button type="button" class="mx-slide-nav-btn prev" aria-label="Previous Slide">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <button type="button" class="mx-slide-nav-btn next" aria-label="Next Slide">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </button>

        <div class="mx-slide-dots">
          ${dotsHtml}
        </div>
      </div>

      <!-- Preserved Platform Contact & Support Details -->
      <div style="font-size: 0.8125rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.15); padding-top: 1.25rem; margin-top: 1rem; z-index: 5;">
        <div>&copy; 2026 Madox Consulting Ltd. All Rights Reserved. Cryptographic audit ledger active.</div>
        <div style="margin-top: 0.35rem; color: #cbd5e1;">
          Support: <a href="mailto:Madoxconsult@gmail.com" style="color: #86efac; text-decoration: none; font-weight: 600;">Madoxconsult@gmail.com</a> &bull; <a href="tel:09167041994" style="color: #86efac; text-decoration: none; font-weight: 600;">+234 916 704 1994 (09167041994)</a>
        </div>
      </div>
    </div>

    <!-- Interactive Form Container -->
    <div class="mx-auth-container" style="flex-direction: column;">
      <!-- Mobile-only brand logo header for small screens -->
      <div class="mx-auth-mobile-logo" style="display: none; align-items: center; justify-content: center; gap: 0.75rem; margin-bottom: 1.25rem;">
        <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.65rem;">
          <img src="/assets/logo.png" alt="Madox Logo" style="height: 42px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.15);">
          <div style="text-align: left;">
            <span style="font-size: 1.2rem; font-weight: 800; color: #123C32; letter-spacing: -0.01em; display: block; line-height: 1.1;">MADOX <span style="color: #D9A441;">AGRI</span></span>
            <span style="font-size: 0.7rem; color: #64748b; font-weight: 600; text-transform: uppercase;">Transaction Platform</span>
          </div>
        </a>
      </div>
      <div class="mx-auth-card">
        ${formCardHtml}
      </div>
      <div style="margin-top: 1.25rem; display: flex; align-items: center; justify-content: center; gap: 0.75rem; font-size: 0.8125rem; color: var(--mx-text-muted);">
        <a href="/choose-language" style="display: inline-flex; align-items: center; gap: 0.35rem; color: var(--mx-brand-primary-dark); font-weight: 600; text-decoration: none; padding: 4px 10px; border-radius: 20px; background: rgba(21, 150, 106, 0.08);">
          ${renderIcon('languages', { size: 14 })}
          <span id="madoxLangBadge">English</span>
        </a>
      </div>
    </div>
  </div>

  <script>
    function togglePasswordVisibility(id) {
      const el = document.getElementById(id);
      if (el) el.type = el.type === 'password' ? 'text' : 'password';
    }

    // Auto-advancing interactive carousel
    (function initAuthSlideshow() {
      const slideshow = document.getElementById('authSlideshow');
      if (!slideshow) return;

      const slides = slideshow.querySelectorAll('.mx-slide-item');
      const dots = slideshow.querySelectorAll('.mx-slide-dot');
      const prevBtn = slideshow.querySelector('.mx-slide-nav-btn.prev');
      const nextBtn = slideshow.querySelector('.mx-slide-nav-btn.next');
      if (!slides.length) return;

      let currentIndex = 0;
      let timer = null;
      const intervalMs = 4500;

      function goToSlide(index) {
        if (index < 0) index = slides.length - 1;
        if (index >= slides.length) index = 0;
        currentIndex = index;

        slides.forEach(function(slide, i) {
          if (i === currentIndex) {
            slide.classList.add('active');
          } else {
            slide.classList.remove('active');
          }
        });

        dots.forEach(function(dot, i) {
          if (i === currentIndex) {
            dot.classList.add('active');
          } else {
            dot.classList.remove('active');
          }
        });
      }

      function startAutoPlay() {
        stopAutoPlay();
        timer = setInterval(function() {
          goToSlide(currentIndex + 1);
        }, intervalMs);
      }

      function stopAutoPlay() {
        if (timer) clearInterval(timer);
        timer = null;
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          goToSlide(currentIndex - 1);
          startAutoPlay();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          goToSlide(currentIndex + 1);
          startAutoPlay();
        });
      }

      dots.forEach(function(dot, i) {
        dot.addEventListener('click', function(e) {
          e.stopPropagation();
          goToSlide(i);
          startAutoPlay();
        });
      });

      slideshow.addEventListener('mouseenter', stopAutoPlay);
      slideshow.addEventListener('mouseleave', startAutoPlay);

      slideshow.setAttribute('tabindex', '0');
      slideshow.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowLeft') {
          goToSlide(currentIndex - 1);
          startAutoPlay();
        } else if (e.key === 'ArrowRight') {
          goToSlide(currentIndex + 1);
          startAutoPlay();
        }
      });

      startAutoPlay();
    })();
  </script>
  ${getMadoxI18nScript()}
</body>
</html>`;
}

const GOOGLE_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" style="flex-shrink:0;">
  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
</svg>`;

function renderGoogleAuthModalHtml(): string {
  return `
    <!-- Google Cloud Setup Modal (shown if credentials are not configured or on request) -->
    <div id="googleSetupModal" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.65); z-index: 99999; align-items: center; justify-content: center; backdrop-filter: blur(6px); padding: 1rem; box-sizing: border-box;">
      <div style="background: #ffffff; border-radius: 18px; max-width: 540px; width: 100%; box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.25); border: 1px solid #e2e8f0; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <div style="padding: 1.25rem 1.5rem; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            ${GOOGLE_SVG}
            <div>
              <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #1e293b;">Google Cloud OAuth Configuration</h3>
              <p style="margin: 0; font-size: 0.75rem; color: #64748b;">Configure Madoxs Agro in Google Cloud Console</p>
            </div>
          </div>
          <button type="button" onclick="closeGoogleSetupModal()" style="border: none; background: #f1f5f9; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #64748b; font-weight: 700; font-size: 1.2rem; transition: background 0.15s ease;" title="Close">&times;</button>
        </div>
        <div style="padding: 1.25rem 1.5rem; max-height: 70vh; overflow-y: auto; font-size: 0.875rem; color: #334155; line-height: 1.55;">
          <p style="margin-top: 0; margin-bottom: 0.85rem;">To connect Madoxs Agro to Google's official account selector, configure an OAuth 2.0 Client in Google Cloud:</p>
          <ol style="margin: 0 0 1rem; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 0.6rem;">
            <li>Navigate to the <a href="https://console.cloud.google.com/apis/credentials" target="_blank" style="color: #15966A; font-weight: 600; text-decoration: underline;">Google Cloud Console Credentials</a> page.</li>
            <li>Under <strong>OAuth consent screen</strong>, set Application name to <strong>Madoxs Agro</strong>, and add user support and developer contact emails.</li>
            <li>Click <strong>Create Credentials</strong> &rarr; <strong>OAuth client ID</strong>.</li>
            <li>Select Application type: <strong>Web application</strong>.</li>
            <li>Set <strong>Authorized JavaScript origins</strong>:
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.35rem 0.6rem; font-family: monospace; font-size: 0.8rem; margin-top: 0.25rem;">http://localhost:3000</div>
            </li>
            <li>Set <strong>Authorized redirect URIs</strong>:
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.35rem 0.6rem; font-family: monospace; font-size: 0.8rem; margin-top: 0.25rem;">http://localhost:3000/api/v1/auth/google/callback</div>
            </li>
            <li>Save and copy your <strong>Client ID</strong> and <strong>Client Secret</strong> into your <code style="background: #f1f5f9; padding: 2px 5px; border-radius: 4px;">.env</code> file:
              <pre style="background: #0f172a; color: #e2e8f0; border-radius: 8px; padding: 0.75rem; font-family: monospace; font-size: 0.75rem; overflow-x: auto; margin: 0.35rem 0 0;">GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/auth/google/callback</pre>
            </li>
          </ol>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 0.75rem; font-size: 0.8rem; color: #166534;">
            <strong>Official Authentication:</strong> When credentials are active, clicking <em>Continue with Google</em> opens Google's official account selector displaying all user accounts on the device.
          </div>
        </div>
        <div style="padding: 1rem 1.5rem; background: #f8fafc; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end;">
          <button type="button" onclick="closeGoogleSetupModal()" style="padding: 0.55rem 1.25rem; background: #15966A; color: #ffffff; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">Understood</button>
        </div>
      </div>
    </div>

    <script>
      function startGoogleOAuth(mode) {
        const urlParams = new URLSearchParams(window.location.search);
        let returnUrl = urlParams.get('returnUrl') || '';
        if (returnUrl && (!returnUrl.startsWith('/') || returnUrl.startsWith('//') || returnUrl.startsWith('/\\\\') || returnUrl.includes(':'))) {
          returnUrl = '';
        }
        let accountType = '';
        const accSelect = document.getElementById('accountType');
        if (accSelect) {
          accountType = accSelect.value;
        }
        const query = new URLSearchParams();
        if (mode) query.set('mode', mode);
        if (returnUrl) query.set('returnUrl', returnUrl);
        if (accountType) query.set('accountType', accountType);

        window.location.href = '/api/v1/auth/google/initiate?' + query.toString();
      }

      function openGoogleAuthModal(mode) {
        startGoogleOAuth(mode);
      }

      function openGoogleSetupModal() {
        const modal = document.getElementById('googleSetupModal');
        if (modal) modal.style.display = 'flex';
      }

      function closeGoogleSetupModal() {
        const modal = document.getElementById('googleSetupModal');
        if (modal) modal.style.display = 'none';
      }

      // Check query parameters on page load for notices and errors
      (function() {
        const urlParams = new URLSearchParams(window.location.search);
        const notice = urlParams.get('notice');
        const error = urlParams.get('error');

        const noticeBox = document.getElementById('loginNotice') || document.getElementById('regNotice');
        const errBox = document.getElementById('loginErr') || document.getElementById('regErr');

        if (notice === 'google_cancelled') {
          if (noticeBox) {
            const msgEl = noticeBox.querySelector('div:last-child') || noticeBox;
            msgEl.textContent = 'Google sign-in was cancelled. You can try again or use your email and password.';
            noticeBox.style.display = 'block';
          }
        } else if (error === 'google_oauth_unconfigured') {
          if (errBox) {
            const msgEl = errBox.querySelector('div:last-child') || errBox;
            msgEl.innerHTML = '<strong>Google Authentication Setup Required:</strong> Google OAuth credentials (Client ID and Secret) are not yet configured in your environment. <div style="margin-top:0.4rem;"><button type="button" onclick="openGoogleSetupModal()" style="border: 1px solid #b91c1c; background: #ffffff; color: #b91c1c; padding: 4px 10px; border-radius: 6px; font-weight: 600; font-size: 0.775rem; cursor: pointer;">View Step-by-Step Setup Guide &rarr;</button></div>';
            errBox.style.display = 'block';
          }
        } else if (error) {
          if (errBox) {
            const msgEl = errBox.querySelector('div:last-child') || errBox;
            msgEl.textContent = error.replace(/_/g, ' ');
            errBox.style.display = 'block';
          }
        }
      })();
    </script>
  `;
}

export function renderLoginPage(slides?: AuthSlideImage[]): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Sign In</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">Access your agricultural transactions and role-specific dashboard.</p>
    </div>

    <!-- Continue with Google Button -->
    <button type="button" onclick="openGoogleAuthModal('signin')" style="display: flex; align-items: center; justify-content: center; gap: 0.75rem; width: 100%; border: 1px solid var(--mx-border); background: #ffffff; color: #1e293b; font-weight: 700; font-size: 0.95rem; padding: 0.75rem 1.25rem; border-radius: var(--mx-radius-md); cursor: pointer; transition: all 0.2s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.06); margin-bottom: 1.25rem;">
      ${GOOGLE_SVG}
      <span>Continue with Google</span>
    </button>

    <div style="display: flex; align-items: center; text-align: center; margin: 1.25rem 0 1.5rem; color: var(--mx-text-muted); font-size: 0.8125rem;">
      <span style="flex: 1; border-bottom: 1px solid var(--mx-border);"></span>
      <span style="padding: 0 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; font-size: 0.75rem;">or sign in with credentials</span>
      <span style="flex: 1; border-bottom: 1px solid var(--mx-border);"></span>
    </div>

    <form id="loginForm" onsubmit="handleLogin(event)">
      ${renderInput({
        id: 'email',
        label: 'Email, Phone Number, or User ID',
        type: 'text',
        placeholder: 'you@domain.com, +23480..., or usr_...',
        required: true
      })}

      ${renderPasswordInput({
        id: 'password',
        label: 'Password',
        required: true
      })}

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
        <label class="mx-checkbox-label" style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; cursor: pointer;">
          <input type="checkbox" id="rememberMe" class="mx-checkbox" checked>
          <span>Remember me for 7 days</span>
        </label>
        <a href="/forgot-password" style="font-size: 0.8125rem; font-weight: 600;">Forgot password?</a>
      </div>

      <div id="loginNotice" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'info', message: '' })}
      </div>

      <div id="loginErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Sign In',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem; color: var(--mx-text-muted); border-top: 1px solid var(--mx-border); padding-top: 1.25rem;">
      Don't have an account? <a href="/register" style="font-weight: 700;">Create Account</a>
    </div>

    ${renderGoogleAuthModalHtml()}

    <script>
      async function handleLogin(e) {
        e.preventDefault();
        const errBox = document.getElementById('loginErr');
        errBox.style.display = 'none';

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        const urlParams = new URLSearchParams(window.location.search);
        let returnUrl = urlParams.get('returnUrl') || '';
        if (returnUrl && (!returnUrl.startsWith('/') || returnUrl.startsWith('//') || returnUrl.startsWith('/\\\\') || returnUrl.includes(':'))) {
          returnUrl = '/dashboard';
        }

        try {
          const payload = { email, password, rememberMe };
          if (returnUrl) payload.returnUrl = returnUrl;
          const res = await fetch('/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            localStorage.setItem('matip_token', data.session.token);
            window.location.href = data.redirectUrl || '/dashboard';
          } else {
            if (data.error && data.error.includes('not been verified')) {
              errBox.querySelector('div:last-child').innerHTML = data.error + ' <div style="margin-top:0.5rem;"><a href="/verify-otp" class="mx-btn mx-btn-sm mx-btn-outline">Go to Verification &rarr;</a></div>';
            } else {
              errBox.querySelector('div:last-child').innerText = data.error || 'Authentication failed';
            }
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Sign In', content, slides);
}

export function renderUnauthorizedPage(options?: { userRole?: string; requiredRoles?: string[]; returnUrl?: string; reason?: string }): string {
  const userRole = options?.userRole || 'GUEST';
  const reqRoles = options?.requiredRoles && options.requiredRoles.length > 0 ? options.requiredRoles.join(', ') : 'Authorized Role Assignment';
  const reasonMsg = options?.reason || (userRole === 'NONE'
    ? 'Your account does not currently have an assigned role. Please contact your Organization Administrator or Madox Support to provision your role.'
    : 'You are authenticated, but your current account roles do not permit access to this section of the Madox platform.');
  const content = `
    <div style="text-align: center; padding: 2.5rem 1rem;">
      <div style="display: inline-flex; align-items: center; justify-content: center; width: 68px; height: 68px; border-radius: 50%; background: rgba(229, 62, 62, 0.1); color: var(--mx-danger, #e53e3e); margin-bottom: 1.5rem; border: 2px solid rgba(229, 62, 62, 0.2);">
        ${renderIcon('alert-triangle', { size: 36 })}
      </div>
      <h2 style="font-size: 1.85rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.5rem;">403 — Access Denied</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.95rem; max-width: 440px; margin: 0 auto 1.5rem; line-height: 1.5;">
        ${reasonMsg}
      </p>

      <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 2rem; text-align: left; font-size: 0.875rem;">
        <div style="margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
          <span style="color: var(--mx-text-muted);">Current Active Role:</span>
          <span class="mx-badge mx-badge-neutral">${userRole}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="color: var(--mx-text-muted);">Required Permission:</span>
          <span class="mx-badge mx-badge-danger">${reqRoles}</span>
        </div>
      </div>

      <div style="display: flex; gap: 0.75rem; justify-content: center;">
        <a href="/dashboard" class="mx-btn mx-btn-primary mx-btn-md">Return to Authorized Dashboard</a>
        <button onclick="handleLogout()" class="mx-btn mx-btn-secondary mx-btn-md">Sign Out</button>
      </div>
    </div>

    <script>
      async function handleLogout() {
        const token = localStorage.getItem('matip_token');
        try {
          localStorage.removeItem('matip_token');
          sessionStorage.clear();
          document.cookie = 'matip_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          document.cookie = 'matip_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          await fetch('/api/v1/auth/logout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { 'Authorization': 'Bearer ' + token } : {})
            },
            body: JSON.stringify({ token: token || '' }),
            credentials: 'same-origin'
          });
        } catch (err) {}
        window.location.replace('/login?loggedOut=' + Date.now());
      }
    </script>
  `;
  return renderAuthShell('403 Forbidden — Access Denied', content);
}

export function renderRegisterPage(slides?: AuthSlideImage[]): string {
  const countryOptions = Object.keys(COUNTRIES_DATA).sort((a, b) => {
    if (a === 'Nigeria') return -1;
    if (b === 'Nigeria') return 1;
    return a.localeCompare(b);
  }).map(cName => {
    const c = COUNTRIES_DATA[cName];
    const isSelected = cName === 'Nigeria' ? ' selected' : '';
    return `<option value="${cName}"${isSelected}>${cName} (${c.dialCode})</option>`;
  }).join('\n            ');

  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Create Madox Account</h2>
    </div>

    <!-- Sign up with Google Button -->
    <button type="button" onclick="openGoogleAuthModal('signup')" style="display: flex; align-items: center; justify-content: center; gap: 0.75rem; width: 100%; border: 1px solid var(--mx-border); background: #ffffff; color: #1e293b; font-weight: 700; font-size: 0.95rem; padding: 0.75rem 1.25rem; border-radius: var(--mx-radius-md); cursor: pointer; transition: all 0.2s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.06); margin-bottom: 1.25rem;">
      ${GOOGLE_SVG}
      <span>Sign up with Google</span>
    </button>

    <div style="display: flex; align-items: center; text-align: center; margin: 1.25rem 0 1.5rem; color: var(--mx-text-muted); font-size: 0.8125rem;">
      <span style="flex: 1; border-bottom: 1px solid var(--mx-border);"></span>
      <span style="padding: 0 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; font-size: 0.75rem;">or register with email</span>
      <span style="flex: 1; border-bottom: 1px solid var(--mx-border);"></span>
    </div>

    <form id="regForm" onsubmit="handleRegister(event)">
      <!-- 3-Column Names: First Name, Middle Name (Optional), Last Name -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)); gap: 0.75rem;">
        ${renderInput({ id: 'firstName', label: 'First Name', required: true })}
        ${renderInput({ id: 'middleName', label: 'Middle Name (Optional)', required: false })}
        ${renderInput({ id: 'lastName', label: 'Last Name', required: true })}
      </div>

      ${renderInput({ id: 'email', label: 'Email Address', type: 'email', placeholder: 'name@domain.com', required: true })}

      <!-- Dynamic Country Code Phone Input -->
      <div class="mx-form-group">
        <label class="mx-label" for="phoneNumber"><span>Phone Number<span class="mx-required-mark">*</span></span></label>
        <div style="display: flex; align-items: stretch;">
          <span id="phoneDialCode" style="display: inline-flex; align-items: center; justify-content: center; min-width: 68px; padding: 0.65rem 0.85rem; background: var(--mx-surface-muted, #f1f5f9); border: 1px solid var(--mx-border, #cbd5e1); border-right: none; border-top-left-radius: var(--mx-radius-md, 6px); border-bottom-left-radius: var(--mx-radius-md, 6px); font-weight: 700; color: var(--mx-brand-primary-dark, #123C32); font-size: 0.95rem;">+234</span>
          <input type="tel" id="phoneNumber" class="mx-input" placeholder="8012345678" required style="border-top-left-radius: 0; border-bottom-left-radius: 0; flex: 1;">
        </div>
        <small style="color: var(--mx-text-muted); font-size: 0.75rem; display: block; margin-top: 0.25rem;">Country dial code updates dynamically based on selected Country.</small>
      </div>

      <!-- Account Type -->
      ${renderSelect({
        id: 'accountType',
        name: 'accountType',
        label: 'Account Type',
        required: true,
        options: [
          { value: 'PERSONAL', label: 'Personal Account' },
          { value: 'FARMER', label: 'Farmer' },
          { value: 'VENDOR', label: 'I am a Vendor' },
          { value: 'ORGANIZATION', label: 'Organization' }
        ]
      })}
      <!-- Hidden initialRole for backwards compatibility -->
      <input type="hidden" id="initialRole" name="initialRole" value="SUPPLIER">

      <!-- Country and State (Dropdown with 120+ countries and country-specific states) -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        <div class="mx-form-group">
          <label class="mx-label" for="country"><span>Country<span class="mx-required-mark">*</span></span></label>
          <select id="country" class="mx-select" onchange="handleCountryChange()" required>
            ${countryOptions}
          </select>
        </div>

        <div class="mx-form-group">
          <label class="mx-label" for="state"><span>State<span class="mx-required-mark">*</span></span></label>
          <select id="state" class="mx-select" required>
            <!-- Populated dynamically with states of selected country -->
          </select>
        </div>
      </div>

      <!-- Address -->
      ${renderInput({ id: 'address', label: 'Address', placeholder: 'e.g. 14 Market Road, Central District', required: true })}

      ${renderPasswordInput({ id: 'password', label: 'Password (min. 8 characters, upper/lower/number)', required: true })}
      ${renderPasswordInput({ id: 'confirmPassword', label: 'Confirm Password', required: true })}

      <div style="margin: 1.25rem 0 1.5rem 0;">
        <label class="mx-checkbox-label" for="termsAccepted">
          <input type="checkbox" id="termsAccepted" name="termsAccepted" class="mx-checkbox" required>
          <span style="font-size: 0.8125rem; color: var(--mx-text-muted);">
            I accept the <a href="/terms" target="_blank" style="font-weight: 600;">Terms of Service</a> and <a href="/privacy" target="_blank" style="font-weight: 600;">Privacy Policy</a>. My acceptance will be cryptographically logged.
          </span>
        </label>
      </div>

      <div id="regNotice" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'info', message: '' })}
      </div>

      <div id="regErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Continue',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: var(--mx-text-muted); border-top: 1px solid var(--mx-border); padding-top: 1.25rem;">
      Already have an account? <a href="/login" style="font-weight: 700;">Sign In</a>
    </div>

    ${renderGoogleAuthModalHtml()}

    <script>
      const COUNTRIES_DATA = ${JSON.stringify(COUNTRIES_DATA)};

      function handleCountryChange() {
        const cCountry = document.getElementById('country').value;
        const cfg = COUNTRIES_DATA[cCountry] || COUNTRIES_DATA['Nigeria'];
        
        // 1. Update dial code badge and placeholder
        const dialEl = document.getElementById('phoneDialCode');
        if (dialEl) dialEl.textContent = cfg.dialCode;
        
        const phoneInput = document.getElementById('phoneNumber');
        if (phoneInput && cfg.placeholder) phoneInput.placeholder = cfg.placeholder;

        // 2. Populate states dropdown
        const stateSelect = document.getElementById('state');
        if (stateSelect) {
          stateSelect.innerHTML = cfg.states.map(s => \`<option value="\${s}">\${s}</option>\`).join('');
        }
      }

      // Initialize dropdowns on load
      setTimeout(handleCountryChange, 50);

      async function handleRegister(e) {
        e.preventDefault();
        const errBox = document.getElementById('regErr');
        errBox.style.display = 'none';

        const pwd = document.getElementById('password').value;
        const confirmPwd = document.getElementById('confirmPassword').value;
        const termsAccepted = document.getElementById('termsAccepted').checked;

        if (pwd !== confirmPwd) {
          errBox.querySelector('div:last-child').innerText = 'Passwords do not match.';
          errBox.style.display = 'block';
          return;
        }

        if (!termsAccepted) {
          errBox.querySelector('div:last-child').innerText = 'You must accept the Madox Terms of Service and Privacy Policy.';
          errBox.style.display = 'block';
          return;
        }

        const dialCode = document.getElementById('phoneDialCode')?.textContent?.trim() || '+234';
        let rawPhone = document.getElementById('phoneNumber').value.trim();
        let fullPhone = rawPhone;
        if (rawPhone.startsWith('+')) {
          fullPhone = rawPhone;
        } else if (rawPhone.startsWith('0')) {
          fullPhone = dialCode + rawPhone.substring(1);
        } else {
          fullPhone = dialCode + rawPhone;
        }

        const accType = document.getElementById('accountType')?.value || 'PERSONAL';
        const roleMap = {
          'PERSONAL': 'BUYER',
          'FARMER': 'FARMER',
          'VENDOR': 'SUPPLIER',
          'ORGANIZATION': 'COOPERATIVE'
        };
        const initialRole = roleMap[accType] || 'BUYER';

        const payload = {
          firstName: document.getElementById('firstName').value.trim(),
          middleName: document.getElementById('middleName')?.value.trim() || undefined,
          lastName: document.getElementById('lastName').value.trim(),
          email: document.getElementById('email').value.trim(),
          phoneNumber: fullPhone,
          accountType: accType,
          initialRole: initialRole,
          country: document.getElementById('country').value,
          state: document.getElementById('state').value,
          address: document.getElementById('address')?.value.trim() || undefined,
          password: pwd,
          confirmPassword: confirmPwd,
          termsAccepted: true,
          termsVersion: '2026.1'
        };

        try {
          const res = await fetch('/api/v1/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            sessionStorage.setItem('pending_uid', data.user.userId);
            sessionStorage.setItem('pending_dst', data.user.phoneNumber);
            sessionStorage.setItem('pending_account_type', accType);
            if (data.devOtpCode) sessionStorage.setItem('pending_otp', data.devOtpCode);
            window.location.href = '/choose-language?userId=' + encodeURIComponent(data.user.userId) + '&accountType=' + encodeURIComponent(accType);
          } else {
            errBox.querySelector('div:last-child').innerText = data.error || 'Registration failed';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Register Account - Create Madox Account', content, slides);
}

/**
 * Choose Language View — displayed right after registration or on language preference switch
 * Replicates the Madox language selection interface with 4 supported Nigerian & Global languages.
 */
export function renderChooseLanguagePage(options: { userId?: string; accountType?: string } = {}): string {
  const userId = options.userId || '';
  const accountType = options.accountType || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>Choose your language | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    body {
      background-color: #FAF7F2;
      color: #2E2219;
      font-family: var(--mx-font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      margin: 0;
      padding: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mx-lang-page-container {
      width: 100%;
      max-width: 480px;
      padding: 3rem 1.5rem;
      margin: 0 auto;
      text-align: center;
      box-sizing: border-box;
    }

    .mx-lang-icon-badge {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #E5F2EA;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1.5rem;
      color: #137749;
    }

    .mx-lang-title {
      font-size: 1.85rem;
      font-weight: 800;
      color: #2E2219;
      margin: 0 0 0.65rem 0;
      letter-spacing: -0.01em;
    }

    .mx-lang-subtitle {
      font-size: 0.95rem;
      color: #766B62;
      line-height: 1.5;
      margin: 0 auto 2rem auto;
      max-width: 400px;
    }

    .mx-lang-options {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      margin-bottom: 1.5rem;
    }

    .mx-lang-card {
      border-radius: 12px;
      padding: 1.1rem 1.35rem;
      cursor: pointer;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border: 1.5px solid #E4DDD6;
      background: #FAF7F2;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      user-select: none;
    }

    .mx-lang-card:hover {
      border-color: #BFB5AB;
      background: #F5F1EA;
    }

    .mx-lang-card.active {
      border: 2px solid #137749;
      background: #EBF5EF;
    }

    .mx-lang-card-content {
      display: flex;
      flex-direction: column;
    }

    .mx-lang-card-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: #2E2219;
    }

    .mx-lang-card-sub {
      font-size: 0.875rem;
      color: #877D75;
      margin-top: 2px;
    }

    .mx-lang-check {
      display: none;
      align-items: center;
      justify-content: center;
      color: #137749;
    }

    .mx-lang-card.active .mx-lang-check {
      display: flex;
    }

    .mx-lang-continue-btn {
      width: 100%;
      background: #137749;
      color: #ffffff;
      font-size: 1.05rem;
      font-weight: 700;
      padding: 0.95rem 1.5rem;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      margin-top: 0.75rem;
      box-shadow: 0 2px 4px rgba(19, 119, 73, 0.2);
      transition: background-color 0.2s ease, transform 0.1s ease;
    }

    .mx-lang-continue-btn:hover {
      background: #0E5C38;
    }

    .mx-lang-continue-btn:active {
      transform: translateY(1px);
    }
  </style>
</head>
<body>
  <div class="mx-lang-page-container">
    <!-- Brand Logo -->
    <div style="margin-bottom: 1.5rem; text-align: center;">
      <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.65rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 40px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.12);">
        <span style="font-size: 1.25rem; font-weight: 800; color: #123C32; letter-spacing: -0.01em;">MADOX <span style="color: #D9A441;">AGRI</span></span>
      </a>
    </div>

    <!-- Top Icon Badge -->
    <div class="mx-lang-icon-badge">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m5 8 6 6"/>
        <path d="m4 14 6-6 2-3"/>
        <path d="M2 5h12"/>
        <path d="M7 2h1"/>
        <path d="m22 22-5-10-5 10"/>
        <path d="M14 18h6"/>
      </svg>
    </div>

    <!-- Header -->
    <h1 class="mx-lang-title">Choose your language</h1>
    <p class="mx-lang-subtitle">Pick the language you'd like to use across Madox. You can change it later.</p>

    <!-- Language Card Options -->
    <div class="mx-lang-options" id="langOptions">
      <div class="mx-lang-card active" data-lang="en" onclick="selectLang('en')">
        <div class="mx-lang-card-content">
          <span class="mx-lang-card-title">English</span>
          <span class="mx-lang-card-sub">English</span>
        </div>
        <div class="mx-lang-check">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>

      <div class="mx-lang-card" data-lang="ha" onclick="selectLang('ha')">
        <div class="mx-lang-card-content">
          <span class="mx-lang-card-title">Hausa</span>
          <span class="mx-lang-card-sub">Hausa</span>
        </div>
        <div class="mx-lang-check">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>

      <div class="mx-lang-card" data-lang="yo" onclick="selectLang('yo')">
        <div class="mx-lang-card-content">
          <span class="mx-lang-card-title">Yorùbá</span>
          <span class="mx-lang-card-sub">Yoruba</span>
        </div>
        <div class="mx-lang-check">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>

      <div class="mx-lang-card" data-lang="ig" onclick="selectLang('ig')">
        <div class="mx-lang-card-content">
          <span class="mx-lang-card-title">Igbo</span>
          <span class="mx-lang-card-sub">Igbo</span>
        </div>
        <div class="mx-lang-check">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
      </div>
    </div>

    <!-- Hidden inputs to preserve context -->
    <input type="hidden" id="langUserId" value="${userId}">
    <input type="hidden" id="langAccountType" value="${accountType}">

    <!-- Next Button -->
    <button type="button" class="mx-lang-continue-btn" onclick="submitLanguage()">Next</button>
  </div>

  <script>
    let selectedLang = 'en';

    // Initialize from existing cookie or localStorage if set
    try {
      const match = document.cookie.match(/(^|;)\\s*madox_lang=([^;]+)/);
      const saved = (match ? match[2] : null) || localStorage.getItem('madox_lang');
      if (saved && ['en', 'ha', 'yo', 'ig'].includes(saved)) {
        selectedLang = saved;
        highlightCard(saved);
      }
    } catch(e) {}

    function highlightCard(langCode) {
      document.querySelectorAll('.mx-lang-card').forEach(function(card) {
        if (card.getAttribute('data-lang') === langCode) {
          card.classList.add('active');
        } else {
          card.classList.remove('active');
        }
      });
    }

    function selectLang(langCode) {
      selectedLang = langCode;
      highlightCard(langCode);
    }

    async function submitLanguage() {
      // 1. Store locally
      try {
        localStorage.setItem('madox_lang', selectedLang);
        sessionStorage.setItem('madox_lang', selectedLang);
      } catch(e) {}
      document.cookie = 'madox_lang=' + selectedLang + '; path=/; max-age=31536000; SameSite=Lax';

      // 2. Persist to server if userId is present in input, URL, or sessionStorage
      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('langUserId')?.value || urlParams.get('userId') || sessionStorage.getItem('pending_uid') || '';
      const accType = document.getElementById('langAccountType')?.value || urlParams.get('accountType') || sessionStorage.getItem('pending_account_type') || '';

      if (uid) {
        try {
          await fetch('/api/v1/auth/set-language', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: uid, language: selectedLang })
          });
        } catch(e) {}
      }

      // 3. If Vendor, Personal, or Organization Account -> go to /verify-identity; otherwise -> /verify-otp
      if (accType === 'VENDOR' || accType === 'PERSONAL' || accType === 'ORGANIZATION') {
        window.location.href = '/verify-identity?userId=' + encodeURIComponent(uid) + '&accountType=' + encodeURIComponent(accType);
      } else if (uid) {
        window.location.href = '/verify-otp?userId=' + encodeURIComponent(uid);
      } else {
        const dest = sessionStorage.getItem('pending_dst');
        if (dest) {
          window.location.href = '/verify-otp';
        } else {
          window.location.href = '/login';
        }
      }
    }
  </script>
  ${getMadoxI18nScript()}
</body>
</html>`;
}

/**
 * Verify Your Identity View — for Vendors, Personal Accounts, and Organization Representatives entering NIN or BVN
 * Matches the reference design with 6-pill progress bar, fingerprint & card badges, and 11-digit verification.
 */
export function renderVerifyIdentityPage(options: { userId?: string; accountType?: string; returnUrl?: string } = {}): string {
  const userId = options.userId || '';
  const accountType = options.accountType || '';
  const returnUrl = options.returnUrl || '';
  const isOrganization = accountType.toUpperCase() === 'ORGANIZATION';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>Verify Your Identity | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    body {
      background-color: #FAF7F2;
      color: #2E2219;
      font-family: var(--mx-font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      margin: 0;
      padding: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mx-identity-container {
      width: 100%;
      max-width: 480px;
      padding: 3rem 1.5rem;
      margin: 0 auto;
      text-align: center;
      box-sizing: border-box;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .mx-id-card {
      border-radius: 12px;
      padding: 1.15rem 1.25rem;
      cursor: pointer;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 1rem;
      border: 1.5px solid #E4DDD6;
      background: #FAF7F2;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      margin-bottom: 0.85rem;
      user-select: none;
    }

    .mx-id-card:hover {
      border-color: #137749;
      background: #FFFFFF;
      box-shadow: 0 4px 12px rgba(0,0,0,0.05);
    }

    .mx-id-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .mx-id-name {
      font-size: 1.05rem;
      font-weight: 700;
      color: #2E2219;
      margin-bottom: 2px;
    }

    .mx-id-sub {
      font-size: 0.875rem;
      color: #766B62;
    }

    .mx-id-input-label {
      font-size: 0.95rem;
      font-weight: 600;
      color: #2E2219;
      margin-bottom: 0.5rem;
      text-align: left;
      display: block;
    }

    .mx-id-input {
      width: 100%;
      border: 1.5px solid #E4DDD6;
      border-radius: 10px;
      padding: 0.9rem 1.15rem;
      font-size: 1.1rem;
      font-weight: 500;
      color: #2E2219;
      background: #FAF7F2;
      box-sizing: border-box;
      letter-spacing: 0.05em;
      transition: all 0.2s;
    }

    .mx-id-input:focus {
      border-color: #137749;
      outline: none;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(19, 119, 73, 0.12);
    }

    .mx-id-back-btn {
      background: none;
      border: none;
      color: #766B62;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      padding: 0.75rem 1rem;
      border-radius: 6px;
      transition: color 0.2s;
    }

    .mx-id-back-btn:hover {
      color: #2E2219;
    }

    .mx-id-verify-btn {
      background: #5EA582;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 0.85rem 2.25rem;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      min-width: 140px;
      min-height: 48px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 4px rgba(94, 165, 130, 0.25);
      transition: background-color 0.2s;
    }

    .mx-id-verify-btn:hover {
      background: #4A8C6B;
    }

    .mx-skip-link {
      color: #766B62;
      font-size: 0.95rem;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
      transition: color 0.2s;
    }

    .mx-skip-link:hover {
      color: #2E2219;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="mx-identity-container">
    <!-- Brand Logo -->
    <div style="margin-bottom: 1.5rem; text-align: center;">
      <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.65rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 40px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.12);">
        <span style="font-size: 1.25rem; font-weight: 800; color: #123C32; letter-spacing: -0.01em;">MADOX <span style="color: #D9A441;">AGRI</span></span>
      </a>
    </div>

    <!-- Top Progress Bar (6 pills: 4 filled green, 2 beige) -->
    <div style="display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 2rem;">
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #E4DDD6;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #E4DDD6;"></span>
    </div>

    <!-- Shield Icon Badge -->
    <div style="width: 56px; height: 56px; border-radius: 50%; background: #E5F2EA; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1.25rem; color: #137749;">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="m9 12 2 2 4-4"/>
      </svg>
    </div>

    <!-- Header -->
    <h1 style="font-size: 1.85rem; font-weight: 800; color: #2E2219; margin: 0 0 0.65rem 0; letter-spacing: -0.01em;">Verify Your Identity</h1>
    <p style="font-size: 0.95rem; color: #766B62; line-height: 1.5; margin: 0 auto 1.25rem auto; max-width: 440px;">Choose how you'd like to verify your identity. This helps keep everyone on the platform safe.</p>
    ${isOrganization ? `
    <div style="background: #E8F8F2; border: 1px solid #A7F3D0; border-radius: 10px; padding: 0.65rem 1rem; margin: 0 auto 1.5rem auto; font-size: 0.84rem; color: #065F46; font-weight: 600;">
      Step 1 of 2: Verify Representative Identity (NIN or BVN) &rarr; Step 2: Verify Organization CAC &amp; TIN
    </div>
    ` : '<div style="margin-bottom: 0.75rem;"></div>'}

    <!-- Hidden input to preserve userId, accountType & returnUrl context -->
    <input type="hidden" id="identityUserId" value="${userId}">
    <input type="hidden" id="identityAccountType" value="${accountType}">
    <input type="hidden" id="identityReturnUrl" value="${returnUrl}">

    <!-- Screen 1: Method Selection -->
    <div id="stepMethodSelect">
      <div class="mx-id-card" onclick="chooseMethod('NIN')">
        <div class="mx-id-icon-box" style="background: #E1EFFE;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1A56DB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/>
            <path d="M14 13.12c0 2.38 0 6.38-1 8.88"/>
            <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/>
            <path d="M2 12a10 10 0 0 1 18-6"/>
            <path d="M2 16h.01"/>
            <path d="M21.8 16c.2-2 .131-5.354 0-6"/>
            <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/>
            <path d="M8.65 22c.21-.66.45-1.32.57-2"/>
            <path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>
          </svg>
        </div>
        <div class="mx-id-info">
          <div class="mx-id-name">NIN Number</div>
          <div class="mx-id-sub">Verify with your National Identification Number</div>
        </div>
      </div>

      <div class="mx-id-card" onclick="chooseMethod('BVN')">
        <div class="mx-id-icon-box" style="background: #DEF7EC;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E9F6E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="20" height="14" x="2" y="5" rx="2"/>
            <line x1="2" x2="22" y1="10" y2="10"/>
          </svg>
        </div>
        <div class="mx-id-info">
          <div class="mx-id-name">BVN Number</div>
          <div class="mx-id-sub">Verify with your Bank Verification Number</div>
        </div>
      </div>

      <div style="margin-top: 2rem;">
        <a href="javascript:void(0)" onclick="handleSkip()" class="mx-skip-link">Skip for now</a>
      </div>
    </div>

    <!-- Screen 2: Number Input & Verify -->
    <div id="stepNumberInput" style="display: none;">
      <label id="idNumberLabel" class="mx-id-input-label">Enter your NIN (11 digits)</label>
      <input type="text" id="idNumberInput" inputmode="numeric" maxlength="11" placeholder="11757815689" class="mx-id-input" oninput="handleIdInput(this)" onkeydown="if(event.key==='Enter') submitVerification()">
      <div id="idVerifyErr" style="display: none; color: #dc2626; font-size: 0.85rem; margin-top: 0.5rem; text-align: left;"></div>

      <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.75rem;">
        <button type="button" class="mx-id-back-btn" onclick="backToMethodSelect()">Back</button>
        <button type="button" id="verifyBtn" class="mx-id-verify-btn" onclick="submitVerification()">
          <span id="verifyBtnText">Verify</span>
          <span id="verifyBtnSpinner" style="display: none;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" style="animation: spin 0.8s linear infinite;">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          </span>
        </button>
      </div>

      <div style="margin-top: 1.5rem;">
        <a href="javascript:void(0)" onclick="handleSkip()" class="mx-skip-link">Skip for now</a>
      </div>
    </div>
  </div>

  <script>
    let selectedMethod = 'NIN';

    // Check if method is provided in URL query param
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const m = urlParams.get('method');
      if (m && (m.toUpperCase() === 'NIN' || m.toUpperCase() === 'BVN')) {
        chooseMethod(m.toUpperCase());
      }
    } catch(e) {}

    function chooseMethod(method) {
      selectedMethod = method;
      document.getElementById('idNumberLabel').textContent = 'Enter your ' + method + ' (11 digits)';
      const input = document.getElementById('idNumberInput');
      input.placeholder = method === 'NIN' ? '11757815689' : '22334455667';
      input.value = '';
      document.getElementById('idVerifyErr').style.display = 'none';

      document.getElementById('stepMethodSelect').style.display = 'none';
      document.getElementById('stepNumberInput').style.display = 'block';
      setTimeout(function() { input.focus(); }, 50);
    }

    function backToMethodSelect() {
      document.getElementById('stepNumberInput').style.display = 'none';
      document.getElementById('stepMethodSelect').style.display = 'block';
      document.getElementById('idVerifyErr').style.display = 'none';
    }

    function handleIdInput(el) {
      el.value = el.value.replace(/\\D/g, '').slice(0, 11);
      document.getElementById('idVerifyErr').style.display = 'none';
    }

    async function submitVerification() {
      const input = document.getElementById('idNumberInput');
      const val = input.value.trim();
      const errBox = document.getElementById('idVerifyErr');

      if (!val || val.length !== 11) {
        errBox.textContent = 'Please enter a valid 11-digit ' + selectedMethod + ' number.';
        errBox.style.display = 'block';
        input.focus();
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('identityUserId')?.value || urlParams.get('userId') || sessionStorage.getItem('pending_uid') || '';

      // Set loading state (spinner matching screenshot)
      const btn = document.getElementById('verifyBtn');
      const textSpan = document.getElementById('verifyBtnText');
      const spinnerSpan = document.getElementById('verifyBtnSpinner');
      btn.disabled = true;
      textSpan.style.display = 'none';
      spinnerSpan.style.display = 'inline-flex';

      try {
        if (uid) {
          const res = await fetch('/api/v1/auth/verify-identity', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: uid, method: selectedMethod, idNumber: val })
          });
          const data = await res.json();
          if (!data.success && data.error) {
            errBox.textContent = data.error;
            errBox.style.display = 'block';
            btn.disabled = false;
            textSpan.style.display = 'inline';
            spinnerSpan.style.display = 'none';
            return;
          }
          if (data.token) {
            try { localStorage.setItem('matip_token', data.token); } catch(e) {}
          }
        }
      } catch(e) {}

      // Advance to Organization Verification (for ORGANIZATION accounts) or Identity Verified screen
      const accType = (document.getElementById('identityAccountType')?.value || urlParams.get('accountType') || sessionStorage.getItem('pending_account_type') || '').toUpperCase();
      const returnUrl = document.getElementById('identityReturnUrl')?.value || urlParams.get('returnUrl') || '';
      setTimeout(function() {
        if (accType === 'ORGANIZATION') {
          let orgDest = '/verify-organization?userId=' + encodeURIComponent(uid) + '&method=' + encodeURIComponent(selectedMethod) + '&accountType=ORGANIZATION';
          if (returnUrl) {
            orgDest += '&returnUrl=' + encodeURIComponent(returnUrl);
          }
          window.location.href = orgDest;
          return;
        }
        let dest = '/identity-verified?userId=' + encodeURIComponent(uid) + '&method=' + encodeURIComponent(selectedMethod);
        if (accType) {
          dest += '&accountType=' + encodeURIComponent(accType);
        }
        if (returnUrl) {
          dest += '&returnUrl=' + encodeURIComponent(returnUrl);
        }
        window.location.href = dest;
      }, 500);
    }

    async function handleSkip() {
      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('identityUserId')?.value || urlParams.get('userId') || sessionStorage.getItem('pending_uid') || '';
      const accType = (document.getElementById('identityAccountType')?.value || urlParams.get('accountType') || sessionStorage.getItem('pending_account_type') || '').toUpperCase();
      const returnUrl = document.getElementById('identityReturnUrl')?.value || urlParams.get('returnUrl') || '';

      if (uid) {
        try {
          await fetch('/api/v1/auth/skip-identity', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: uid })
          });
        } catch(e) {}
        if (accType === 'ORGANIZATION') {
          let orgDest = '/verify-organization?userId=' + encodeURIComponent(uid) + '&accountType=ORGANIZATION';
          if (returnUrl) orgDest += '&returnUrl=' + encodeURIComponent(returnUrl);
          window.location.href = orgDest;
        } else if (returnUrl) {
          window.location.href = returnUrl;
        } else if (accType === 'VENDOR') {
          window.location.href = '/vendor-workspace?userId=' + encodeURIComponent(uid);
        } else if (accType === 'PERSONAL' || accType === 'FARMER') {
          window.location.href = '/buyer-workspace?userId=' + encodeURIComponent(uid);
        } else {
          window.location.href = '/verify-otp?userId=' + encodeURIComponent(uid);
        }
      } else {
        if (returnUrl) {
          window.location.href = returnUrl;
        } else if (accType === 'VENDOR') {
          window.location.href = '/vendor-workspace';
        } else if (accType === 'PERSONAL' || accType === 'FARMER') {
          window.location.href = '/buyer-workspace';
        } else {
          window.location.href = '/verify-otp';
        }
      }
    }
  </script>
  ${getMadoxI18nScript()}
</body>
</html>`;
}

/**
 * Verify Your Organization View — for Organization Accounts entering CAC Registration Number & TIN Number
 * Displayed right after personal NIN/BVN verification for Organization accounts.
 */
export function renderVerifyOrganizationPage(options: {
  userId?: string;
  method?: string;
  organizationName?: string;
  cacNumber?: string;
  tinNumber?: string;
  returnUrl?: string;
} = {}): string {
  const userId = options.userId || '';
  const idMethod = (options.method || 'NIN').toUpperCase() === 'BVN' ? 'BVN' : 'NIN';
  const organizationName = options.organizationName || '';
  const cacNumber = options.cacNumber || '';
  const tinNumber = options.tinNumber || '';
  const returnUrl = options.returnUrl || '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>Verify Your Organization | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    body {
      background-color: #FAF7F2;
      color: #2E2219;
      font-family: var(--mx-font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      margin: 0;
      padding: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mx-org-verify-container {
      width: 100%;
      max-width: 480px;
      padding: 3rem 1.5rem;
      margin: 0 auto;
      text-align: center;
      box-sizing: border-box;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    .mx-org-field-group {
      margin-bottom: 1.15rem;
      text-align: left;
    }

    .mx-org-label {
      font-size: 0.92rem;
      font-weight: 700;
      color: #2E2219;
      margin-bottom: 0.4rem;
      display: block;
    }

    .mx-org-hint {
      font-size: 0.78rem;
      color: #766B62;
      margin-top: 0.25rem;
      display: block;
    }

    .mx-org-input {
      width: 100%;
      border: 1.5px solid #E4DDD6;
      border-radius: 10px;
      padding: 0.85rem 1.1rem;
      font-size: 1.02rem;
      font-weight: 600;
      color: #2E2219;
      background: #FFFFFF;
      box-sizing: border-box;
      letter-spacing: 0.03em;
      transition: all 0.2s;
    }

    .mx-org-input:focus {
      border-color: #137749;
      outline: none;
      box-shadow: 0 0 0 3px rgba(19, 119, 73, 0.12);
    }

    .mx-org-verify-btn {
      background: #137749;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 0.9rem 2.25rem;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      min-width: 170px;
      min-height: 48px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(19, 119, 73, 0.25);
      transition: background-color 0.2s;
    }

    .mx-org-verify-btn:hover {
      background: #0E5C38;
    }

    .mx-org-back-btn {
      background: none;
      border: none;
      color: #766B62;
      font-size: 0.98rem;
      font-weight: 600;
      cursor: pointer;
      padding: 0.75rem 1rem;
      border-radius: 6px;
      transition: color 0.2s;
    }

    .mx-org-back-btn:hover {
      color: #2E2219;
    }

    .mx-skip-link {
      color: #766B62;
      font-size: 0.95rem;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
      transition: color 0.2s;
    }

    .mx-skip-link:hover {
      color: #2E2219;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="mx-org-verify-container">
    <!-- Brand Logo -->
    <div style="margin-bottom: 1.5rem; text-align: center;">
      <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.65rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 40px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.12);">
        <span style="font-size: 1.25rem; font-weight: 800; color: #123C32; letter-spacing: -0.01em;">MADOX <span style="color: #D9A441;">AGRI</span></span>
      </a>
    </div>

    <!-- Top Progress Bar (6 pills: 5 filled green, 1 beige) -->
    <div style="display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 2rem;">
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #137749;"></span>
      <span style="width: 34px; height: 4px; border-radius: 4px; background: #E4DDD6;"></span>
    </div>

    <!-- Building / Corporate Shield Icon Badge -->
    <div style="width: 56px; height: 56px; border-radius: 50%; background: #E5F2EA; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1.15rem; color: #137749;">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#137749" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
        <path d="M9 22v-4h6v4"/>
        <path d="M8 6h.01"/>
        <path d="M16 6h.01"/>
        <path d="M12 6h.01"/>
        <path d="M12 10h.01"/>
        <path d="M12 14h.01"/>
        <path d="M16 10h.01"/>
        <path d="M16 14h.01"/>
        <path d="M8 10h.01"/>
        <path d="M8 14h.01"/>
      </svg>
    </div>

    <!-- Step 1 Completed Pill -->
    <div style="display: inline-flex; align-items: center; gap: 6px; background: #E8F8F2; border: 1px solid #A7F3D0; color: #065F46; font-size: 0.8rem; font-weight: 700; padding: 0.35rem 0.85rem; border-radius: 999px; margin-bottom: 0.85rem;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      <span>Step 1 Complete: Personal ${idMethod} Verified</span>
    </div>

    <!-- Header -->
    <h1 style="font-size: 1.8rem; font-weight: 800; color: #2E2219; margin: 0 0 0.55rem 0; letter-spacing: -0.01em;">Verify Your Organization</h1>
    <p style="font-size: 0.94rem; color: #766B62; line-height: 1.5; margin: 0 auto 1.75rem auto; max-width: 440px;">
      Enter your Corporate Affairs Commission (CAC) Registration Number and Tax Identification Number (TIN) to verify your organization.
    </p>

    <input type="hidden" id="orgVerifyUserId" value="${userId}">
    <input type="hidden" id="orgVerifyMethod" value="${idMethod}">
    <input type="hidden" id="orgVerifyReturnUrl" value="${returnUrl}">

    <div style="background: #FAF7F2; border: 1.5px solid #E4DDD6; border-radius: 14px; padding: 1.35rem; text-align: left;">
      <div class="mx-org-field-group">
        <label for="organizationNameInput" class="mx-org-label">Registered Organization Name</label>
        <input type="text" id="organizationNameInput" value="${organizationName}" placeholder="e.g. Al-Amin Agro Cooperative Ltd" class="mx-org-input">
        <span class="mx-org-hint">Official legal name registered with the Corporate Affairs Commission</span>
      </div>

      <div class="mx-org-field-group">
        <label for="cacNumberInput" class="mx-org-label">CAC Registration Number <span style="color: #dc2626;">*</span></label>
        <input type="text" id="cacNumberInput" value="${cacNumber}" placeholder="e.g. RC-1234567 or BN-1234567" class="mx-org-input" oninput="document.getElementById('orgVerifyErr').style.display='none'">
        <span class="mx-org-hint">Enter your RC, BN, or IT registration number</span>
      </div>

      <div class="mx-org-field-group" style="margin-bottom: 0.25rem;">
        <label for="tinNumberInput" class="mx-org-label">TIN (Tax Identification Number) <span style="color: #dc2626;">*</span></label>
        <input type="text" id="tinNumberInput" value="${tinNumber}" placeholder="e.g. 12345678-0001" class="mx-org-input" oninput="document.getElementById('orgVerifyErr').style.display='none'" onkeydown="if(event.key==='Enter') submitOrgVerification()">
        <span class="mx-org-hint">FIRS / JTB corporate Tax Identification Number</span>
      </div>

      <div id="orgVerifyErr" style="display: none; color: #dc2626; font-size: 0.85rem; margin-top: 0.75rem; font-weight: 600;"></div>
    </div>

    <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.65rem;">
      <button type="button" class="mx-org-back-btn" onclick="goBackToIdentity()">Back</button>
      <button type="button" id="verifyOrgBtn" class="mx-org-verify-btn" onclick="submitOrgVerification()">
        <span id="verifyOrgBtnText">Verify Organization</span>
        <span id="verifyOrgBtnSpinner" style="display: none;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" style="animation: spin 0.8s linear infinite;">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
        </span>
      </button>
    </div>

    <div style="margin-top: 1.5rem;">
      <a href="javascript:void(0)" onclick="handleSkipOrgVerification()" class="mx-skip-link">Skip for now</a>
    </div>
  </div>

  <script>
    function goBackToIdentity() {
      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('orgVerifyUserId')?.value || urlParams.get('userId') || '';
      window.location.href = '/verify-identity?userId=' + encodeURIComponent(uid) + '&accountType=ORGANIZATION';
    }

    async function submitOrgVerification() {
      const orgName = document.getElementById('organizationNameInput').value.trim();
      const cac = document.getElementById('cacNumberInput').value.trim();
      const tin = document.getElementById('tinNumberInput').value.trim();
      const errBox = document.getElementById('orgVerifyErr');

      if (!cac || cac.length < 4) {
        errBox.textContent = 'Please enter a valid CAC Registration Number (e.g. RC-1234567).';
        errBox.style.display = 'block';
        document.getElementById('cacNumberInput').focus();
        return;
      }

      if (!tin || tin.length < 6) {
        errBox.textContent = 'Please enter a valid Tax Identification Number (TIN) (e.g. 12345678-0001).';
        errBox.style.display = 'block';
        document.getElementById('tinNumberInput').focus();
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('orgVerifyUserId')?.value || urlParams.get('userId') || sessionStorage.getItem('pending_uid') || '';
      const idMethod = document.getElementById('orgVerifyMethod')?.value || urlParams.get('method') || 'NIN';
      const returnUrl = document.getElementById('orgVerifyReturnUrl')?.value || urlParams.get('returnUrl') || '';

      const btn = document.getElementById('verifyOrgBtn');
      const textSpan = document.getElementById('verifyOrgBtnText');
      const spinnerSpan = document.getElementById('verifyOrgBtnSpinner');
      btn.disabled = true;
      textSpan.style.display = 'none';
      spinnerSpan.style.display = 'inline-flex';

      try {
        if (uid) {
          const res = await fetch('/api/v1/auth/verify-organization', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: uid,
              cacNumber: cac,
              tinNumber: tin,
              organizationName: orgName || undefined
            })
          });
          const data = await res.json();
          if (!data.success && data.error) {
            errBox.textContent = data.error;
            errBox.style.display = 'block';
            btn.disabled = false;
            textSpan.style.display = 'inline';
            spinnerSpan.style.display = 'none';
            return;
          }
          if (data.token) {
            try { localStorage.setItem('matip_token', data.token); } catch(e) {}
          }
        }
      } catch(e) {}

      setTimeout(function() {
        let dest = '/identity-verified?userId=' + encodeURIComponent(uid) + '&method=' + encodeURIComponent(idMethod) + '&accountType=ORGANIZATION';
        if (returnUrl) {
          dest += '&returnUrl=' + encodeURIComponent(returnUrl);
        }
        window.location.href = dest;
      }, 450);
    }

    async function handleSkipOrgVerification() {
      const urlParams = new URLSearchParams(window.location.search);
      const uid = document.getElementById('orgVerifyUserId')?.value || urlParams.get('userId') || sessionStorage.getItem('pending_uid') || '';
      const returnUrl = document.getElementById('orgVerifyReturnUrl')?.value || urlParams.get('returnUrl') || '';

      if (uid) {
        try {
          await fetch('/api/v1/auth/skip-organization-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: uid })
          });
        } catch(e) {}
      }
      if (returnUrl) {
        window.location.href = returnUrl;
      } else if (uid) {
        window.location.href = '/organizations?userId=' + encodeURIComponent(uid);
      } else {
        window.location.href = '/organizations';
      }
    }
  </script>
  ${getMadoxI18nScript()}
</body>
</html>`;
}

/**
 * Format date of birth to standard uppercase official identity format (e.g., 14 MAY 1990)
 */
export function formatVerifiedDob(dob?: string): string {
  if (!dob) return '14 MAY 1990';
  const trimmed = dob.trim();
  if (/^\d{1,2}\s+[A-Za-z]+\s+\d{4}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const day = parsed.getUTCDate();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const month = months[parsed.getUTCMonth()];
    const year = parsed.getUTCFullYear();
    return `${day} ${month} ${year}`;
  }
  return trimmed.toUpperCase();
}

/**
 * Identity Verified Confirmation Page
 * Matches reference design with 6-pill progress bar, mint checkmark badge,
 * dynamic user real name & date of birth, optional Organization CAC/TIN details,
 * and "Done" button redirecting to the user's account home page.
 */
export function renderIdentityVerifiedPage(options: {
  userId?: string;
  method?: string;
  verifiedName?: string;
  dateOfBirth?: string;
  accountType?: string;
  cacNumber?: string;
  tinNumber?: string;
  organizationName?: string;
  returnUrl?: string;
} = {}): string {
  const userId = options.userId || '';
  const returnUrl = options.returnUrl || '';
  const accountType = (options.accountType || 'VENDOR').toUpperCase();
  const method = (options.method || 'NIN').toUpperCase() === 'BVN' ? 'BVN' : 'NIN';
  const verifiedName = (
    options.verifiedName ||
    (accountType === 'PERSONAL'
      ? 'VERIFIED USER'
      : accountType === 'FARMER'
        ? 'VERIFIED FARMER'
        : accountType === 'ORGANIZATION'
          ? 'VERIFIED REPRESENTATIVE'
          : 'VERIFIED VENDOR')
  ).toUpperCase();
  const formattedDob = formatVerifiedDob(options.dateOfBirth);
  const isOrganization = accountType === 'ORGANIZATION';
  const cacNumber = options.cacNumber?.trim().toUpperCase() || '';
  const tinNumber = options.tinNumber?.trim().toUpperCase() || '';
  const organizationName = options.organizationName?.trim().toUpperCase() || '';

  const defaultHomeUrl =
    (accountType === 'PERSONAL' || accountType === 'FARMER')
      ? '/buyer-workspace'
      : accountType === 'ORGANIZATION'
        ? '/organizations'
        : '/vendor-workspace';
  const targetUrl = returnUrl || (userId ? `${defaultHomeUrl}?userId=${encodeURIComponent(userId)}` : defaultHomeUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123C32">
  <title>Identity Verified | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}

    body {
      background-color: #FAF7F2;
      color: #2E2219;
      font-family: var(--mx-font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      margin: 0;
      padding: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mx-verified-container {
      width: 100%;
      max-width: 480px;
      padding: 3rem 1.5rem;
      margin: 0 auto;
      text-align: center;
      box-sizing: border-box;
    }

    .mx-verified-pills {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 8px;
      margin-bottom: 2.25rem;
    }

    .mx-verified-pill {
      width: 36px;
      height: 4px;
      border-radius: 4px;
    }

    .mx-verified-pill.active {
      background: #137749;
    }

    .mx-verified-pill.inactive {
      background: #E4DDD6;
    }

    .mx-verified-badge {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #E5F2EA;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 1.5rem;
    }

    .mx-verified-title {
      font-size: 1.85rem;
      font-weight: 800;
      color: #2E2219;
      margin: 0 0 0.5rem 0;
      letter-spacing: -0.01em;
    }

    .mx-verified-subtitle {
      font-size: 0.95rem;
      color: #766B62;
      line-height: 1.5;
      margin: 0 auto 1.75rem auto;
      max-width: 420px;
    }

    .mx-verified-card {
      background: #E8F8F2;
      border: 1.5px solid #A7F3D0;
      border-radius: 12px;
      padding: 1.35rem 1.5rem;
      margin-bottom: 1.75rem;
      text-align: center;
      box-shadow: 0 2px 8px rgba(16, 185, 129, 0.06);
    }

    .mx-verified-label {
      font-size: 0.825rem;
      font-weight: 600;
      color: #5F8B7B;
      letter-spacing: 0.02em;
      margin-bottom: 5px;
    }

    .mx-verified-name {
      font-size: 1.25rem;
      font-weight: 800;
      color: #2E2219;
      letter-spacing: 0.01em;
      text-transform: uppercase;
      word-break: break-word;
    }

    .mx-verified-dob-box {
      margin-top: 1rem;
      padding-top: 0.85rem;
      border-top: 1px dashed rgba(19, 119, 73, 0.22);
    }

    .mx-verified-dob-val {
      font-size: 1.15rem;
      font-weight: 700;
      color: #2E2219;
      letter-spacing: 0.02em;
    }

    .mx-verified-btn {
      width: 100%;
      background: #047857;
      color: #ffffff;
      font-size: 1.05rem;
      font-weight: 700;
      padding: 1rem 1.5rem;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      display: inline-block;
      text-decoration: none;
      box-sizing: border-box;
      box-shadow: 0 2px 6px rgba(4, 120, 87, 0.25);
      transition: background-color 0.2s ease, transform 0.1s ease;
    }

    .mx-verified-btn:hover {
      background: #065F46;
      color: #ffffff;
    }

    .mx-verified-btn:active {
      transform: translateY(1px);
    }
  </style>
</head>
<body>
  <div class="mx-verified-container">
    <!-- Brand Logo -->
    <div style="margin-bottom: 1.5rem; text-align: center;">
      <a href="/" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.65rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 40px; width: auto; object-fit: contain; border-radius: 6px; background: #ffffff; padding: 2px; box-shadow: 0 2px 5px rgba(0,0,0,0.12);">
        <span style="font-size: 1.25rem; font-weight: 800; color: #123C32; letter-spacing: -0.01em;">MADOX <span style="color: #D9A441;">AGRI</span></span>
      </a>
    </div>

    <!-- Top Progress Bar (6 pills: 4 filled green, 2 beige matching screenshot) -->
    <div class="mx-verified-pills">
      <span class="mx-verified-pill active"></span>
      <span class="mx-verified-pill active"></span>
      <span class="mx-verified-pill active"></span>
      <span class="mx-verified-pill active"></span>
      <span class="mx-verified-pill ${isOrganization ? 'active' : 'inactive'}"></span>
      <span class="mx-verified-pill ${isOrganization ? 'active' : 'inactive'}"></span>
    </div>

    <!-- Mint Badge with Checkmark -->
    <div class="mx-verified-badge">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
    </div>

    <!-- Heading & Subtitle -->
    <h1 class="mx-verified-title">Identity Verified</h1>
    <p class="mx-verified-subtitle">${isOrganization && cacNumber
      ? `Your ${method} and Organization (CAC &amp; TIN) have been successfully verified.`
      : `Your ${method} has been successfully verified.`}</p>

    <!-- Verified Info Card with Real Name and Date of Birth (plus CAC & TIN for Organizations) -->
    <div class="mx-verified-card">
      <div class="mx-verified-label">Verified Name</div>
      <div class="mx-verified-name" id="verifiedNameDisplay">${verifiedName}</div>

      <div class="mx-verified-dob-box">
        <div class="mx-verified-label">Date of Birth</div>
        <div class="mx-verified-dob-val" id="verifiedDobDisplay">${formattedDob}</div>
      </div>

      ${isOrganization && (cacNumber || tinNumber) ? `
      <div class="mx-verified-dob-box">
        ${organizationName ? `
        <div style="margin-bottom: 0.65rem;">
          <div class="mx-verified-label">Verified Organization</div>
          <div class="mx-verified-dob-val" id="verifiedOrgNameDisplay">${organizationName}</div>
        </div>
        ` : ''}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <div>
            <div class="mx-verified-label">CAC Registration No.</div>
            <div class="mx-verified-dob-val" id="verifiedCacDisplay" style="font-size: 1rem;">${cacNumber || 'VERIFIED'}</div>
          </div>
          <div>
            <div class="mx-verified-label">TIN Number</div>
            <div class="mx-verified-dob-val" id="verifiedTinDisplay" style="font-size: 1rem;">${tinNumber || 'VERIFIED'}</div>
          </div>
        </div>
      </div>
      ` : ''}
    </div>

    <!-- Done Button (Redirects to Account Home Page) -->
    <a href="${targetUrl}" class="mx-verified-btn" id="doneBtn">
      Done
    </a>
  </div>
  ${getMadoxI18nScript()}
</body>
</html>`;
}

export function renderOtpPage(): string {
  const content = `
    <div style="text-align: center; margin-bottom: 1.5rem;">
      <div style="color: var(--mx-brand-primary); margin-bottom: 0.5rem;">
        ${renderIcon('shield-check', { size: 40 })}
      </div>
      <h2 style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Verify Your Account</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Enter the 6-digit cryptographic verification code dispatched to your phone.
      </p>
    </div>

    <!-- Demo / Sandbox Mode Indicator -->
    <div style="background: var(--mx-brand-secondary, #E7F5EC); border: 1px solid rgba(21, 150, 106, 0.35); border-radius: var(--mx-radius-md); padding: 0.85rem 1rem; margin-bottom: 1.5rem; font-size: 0.85rem; color: var(--mx-brand-primary-dark, #123C32); text-align: left;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem;">
        <span style="font-weight: 700; display: inline-flex; align-items: center; gap: 0.35rem;">
          ${renderIcon('info', { size: 16 })} Demo / Sandbox Mode
        </span>
        <button type="button" onclick="autoFillDemoOtp()" style="background: var(--mx-brand-primary, #15966A); color: #ffffff; border: none; padding: 3px 10px; border-radius: 4px; font-size: 0.75rem; font-weight: 700; cursor: pointer; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.85'" onmouseout="this.style.opacity='1'">
          Auto-fill 111111
        </button>
      </div>
      <div style="font-size: 0.8125rem; color: #1e463a; line-height: 1.45;">
        SMS gateway simulation is active. Enter master demo code <code style="background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px; font-weight: 800; font-family: monospace;">111111</code> or click <strong>Auto-fill</strong> to activate immediately.
      </div>
    </div>

    <form id="otpForm" onsubmit="handleVerifyOtp(event)">
      ${renderOtpInputs('otp')}

      <div id="otpErr" style="display: none; margin-bottom: 1rem;">
        ${renderAlert({ tone: 'danger', message: '' })}
      </div>

      ${renderButton({
        label: 'Verify Code',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.5rem; font-size: 0.875rem;">
      <button type="button" class="mx-btn mx-btn-link" onclick="handleResendOtp()">
        Resend Verification Code
      </button>
    </div>

    <script>
      function autoFillDemoOtp() {
        const code = sessionStorage.getItem('pending_otp') || '111111';
        for (let i = 0; i < 6; i++) {
          const el = document.getElementById('otp_' + i);
          if (el) el.value = code[i] || '1';
        }
      }

      function getOtpValue() {
        let code = '';
        for (let i = 0; i < 6; i++) {
          const el = document.getElementById('otp_' + i);
          code += el ? el.value : '';
        }
        return code;
      }

      function handleOtpInput(current, prefix, idx) {
        if (current.value.length >= 1 && idx < 5) {
          const next = document.getElementById(prefix + '_' + (idx + 1));
          if (next) next.focus();
        }
      }

      function handleOtpBackspace(event, current, prefix, idx) {
        if (event.key === 'Backspace' && current.value === '' && idx > 0) {
          const prev = document.getElementById(prefix + '_' + (idx - 1));
          if (prev) prev.focus();
        }
      }

      async function handleVerifyOtp(e) {
        e.preventDefault();
        const errBox = document.getElementById('otpErr');
        errBox.style.display = 'none';

        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get('userId') || sessionStorage.getItem('pending_uid');
        const code = getOtpValue();

        try {
          const res = await fetch('/api/v1/auth/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, code })
          });
          const data = await res.json();
          if (data.success || data.verified) {
            if (data.session && data.session.token) {
              localStorage.setItem('matip_token', data.session.token);
            }
            window.location.href = '/dashboard';
          } else {
            errBox.querySelector('div:last-child').innerText = data.error || 'Verification failed';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.querySelector('div:last-child').innerText = ex.message;
          errBox.style.display = 'block';
        }
      }

      async function handleResendOtp() {
        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get('userId') || sessionStorage.getItem('pending_uid');
        const res = await fetch('/api/v1/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });
        const data = await res.json();
        if (data.success) {
          if (data.devOtpCode) {
            sessionStorage.setItem('pending_otp', data.devOtpCode);
            alert('New verification code dispatched: ' + data.devOtpCode + ' (or use master demo code: 111111)');
          } else {
            alert('New verification code dispatched. Enter master code: 111111');
          }
        } else {
          alert('Error: ' + data.error);
        }
      }
    </script>
  `;
  return renderAuthShell('Verify OTP', content);
}

export function renderForgotPasswordPage(): string {
  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Forgot Password</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Enter your registered email address or phone number to receive secure Reset Password recovery instructions.
      </p>
    </div>

    <form id="forgotForm" onsubmit="handleForgot(event)">
      ${renderInput({
        id: 'identifier',
        label: 'Email Address or Phone Number',
        placeholder: 'e.g. user@domain.com or +234...',
        required: true
      })}

      <div id="forgotMsg" style="display: none; margin-bottom: 1rem;"></div>

      ${renderButton({
        id: 'forgotSubmitBtn',
        label: 'Send Recovery Instructions',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem;">
      <a href="/login" style="font-weight: 600;">&larr; Return to Sign In</a>
    </div>

    <script>
      async function handleForgot(e) {
        e.preventDefault();
        const msg = document.getElementById('forgotMsg');
        const btn = document.getElementById('forgotSubmitBtn');
        msg.style.display = 'none';

        const identifier = document.getElementById('identifier').value.trim();
        if (!identifier) return;

        btn.disabled = true;
        btn.innerText = 'Processing Request...';

        try {
          const res = await fetch('/api/v1/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success" role="alert">' +
              '<strong>Recovery Request Processed:</strong> ' +
              (data.message || 'If an account matches the information provided, recovery instructions will be sent.') +
              '<div style="margin-top: 0.5rem; font-size: 0.8rem; color: var(--mx-text-muted);">' +
              'Please check your email inbox or SMS notifications for your secure password reset link.' +
              '</div></div>';
            msg.style.display = 'block';
            document.getElementById('identifier').value = '';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + (data.error || 'Failed to process request.') + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + ex.message + '</div>';
          msg.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.innerText = 'Send Recovery Instructions';
        }
      }
    </script>
  `;
  return renderAuthShell('Forgot Password', content);
}

export function renderResetPasswordPage(options?: { token?: string }): string {
  const initialToken = options?.token || '';
  const tokenField = initialToken
    ? `<input type="hidden" id="token" value="${initialToken}">`
    : renderInput({
        id: 'token',
        label: 'Password Reset Token',
        placeholder: 'rst_...',
        required: true,
        helpText: 'Paste the reset token received via email or SMS notification.'
      });

  const content = `
    <div style="margin-bottom: 1.5rem;">
      <h2 style="font-size: 1.6rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.35rem;">Set New Password</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.875rem;">
        Choose a strong, unique password to protect your Madox transactions and account security.
      </p>
    </div>

    <form id="resetPasswordForm" onsubmit="handleResetPassword(event)">
      ${tokenField}

      ${renderPasswordInput({
        id: 'newPassword',
        label: 'New Password',
        required: true,
        helpText: 'Must contain at least 8 characters, one uppercase letter, one lowercase letter, and one number or special character.'
      })}

      ${renderPasswordInput({
        id: 'confirmPassword',
        label: 'Confirm New Password',
        required: true
      })}

      <div id="resetMsg" style="display: none; margin-bottom: 1rem;"></div>

      ${renderButton({
        id: 'resetSubmitBtn',
        label: 'Update Password & Sign In',
        type: 'submit',
        variant: 'primary',
        fullWidth: true,
        size: 'lg'
      })}
    </form>

    <div style="text-align: center; margin-top: 1.75rem; font-size: 0.875rem;">
      <a href="/login" style="font-weight: 600;">Return to Sign In</a>
    </div>

    <script>
      async function handleResetPassword(e) {
        e.preventDefault();
        const msg = document.getElementById('resetMsg');
        const btn = document.getElementById('resetSubmitBtn');
        msg.style.display = 'none';

        const token = document.getElementById('token').value.trim();
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">New password and confirmation do not match.</div>';
          msg.style.display = 'block';
          return;
        }

        btn.disabled = true;
        btn.innerText = 'Updating Password...';

        try {
          const res = await fetch('/api/v1/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, newPassword, confirmPassword })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success" role="alert">' +
              '<strong>Password Reset Successful!</strong> ' +
              (data.message || 'Your password has been changed. All previous sessions have been signed out.') +
              '<div style="margin-top: 0.5rem;"><a href="/login" class="mx-btn mx-btn-sm mx-btn-primary">Sign In Now &rarr;</a></div>' +
              '</div>';
            msg.style.display = 'block';
            document.getElementById('resetPasswordForm').reset();
            setTimeout(() => { window.location.href = '/login'; }, 2000);
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + (data.error || 'Password reset failed.') + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger" role="alert">' + ex.message + '</div>';
          msg.style.display = 'block';
        } finally {
          btn.disabled = false;
          btn.innerText = 'Update Password & Sign In';
        }
      }
    </script>
  `;
  return renderAuthShell('Set New Password', content);
}

// ==========================================
// 6.7 PROGRESSIVE ONBOARDING WIZARD PAGE
// ==========================================
export function renderOnboardingPage(): string {
  const content = `
    <div class="onboarding-wizard mx-onboarding-wizard" style="margin-bottom: 2rem;">
      <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
        <span class="mx-badge mx-badge-success">STEP 3 OF 4</span>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted);">ACCOUNT VERIFIED</span>
      </div>
      <h2 style="font-size: 1.8rem; font-weight: 800; color: var(--mx-text-heading); margin-bottom: 0.5rem;">Complete Your Profile</h2>
      <p style="color: var(--mx-text-muted); font-size: 0.9375rem;">
        Configure your participant role, primary commodities, and organization context before entering your role dashboard.
      </p>
    </div>

    <!-- Step 1: Participant Identity Profile -->
    <div class="mx-card" style="margin-bottom: 1.5rem;">
      <h3 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem;">
        ${renderIcon('leaf', { size: 20 })} 1. Agricultural Activity & Commodities
      </h3>

      <form id="profileOnboardingForm" onsubmit="handleProfileSubmit(event)">
        ${renderSelect({
          id: 'onboardParticipantType',
          label: 'Participant Classification',
          required: true,
          options: [
            { value: 'FARMER', label: 'Commercial / Smallholder Farmer' },
            { value: 'AGGREGATOR', label: 'Produce Aggregator & Buying Hub' },
            { value: 'BUYER', label: 'Industrial Processor / Off-Taker' },
            { value: 'SELLER', label: 'Agro-Dealer / Input Distributor' },
            { value: 'WAREHOUSE_OPERATOR', label: 'Licensed Warehouse / Silo Bin Operator' },
            { value: 'LOGISTICS_PROVIDER', label: 'Haulage / Transport Fleet' },
            { value: 'COOPERATIVE_MEMBER', label: 'Cooperative Society Member' }
          ]
        })}

        <div class="mx-form-group">
          <label class="mx-label"><span>Select Primary Commodities</span></label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; padding: 0.5rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md);">
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="MAIZE" class="mx-checkbox" checked> <span>White / Yellow Maize</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SOYBEANS" class="mx-checkbox" checked> <span>Soybeans</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="PADDY_RICE" class="mx-checkbox"> <span>Paddy Rice</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SORGHUM" class="mx-checkbox"> <span>Sorghum</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="SESAME" class="mx-checkbox"> <span>Sesame Seeds</span></label>
            <label class="mx-checkbox-label"><input type="checkbox" name="commodities" value="COWPEA" class="mx-checkbox"> <span>Cowpea / Beans</span></label>
          </div>
        </div>

        ${renderInput({
          id: 'operatingLga',
          label: 'Primary Farming District / Operational LGA',
          placeholder: 'e.g. Zaria, Kaduna / Giwa / Dambatta',
          required: true
        })}

        <div id="profileOnboardMsg" style="display: none; margin-bottom: 1rem;"></div>

        ${renderButton({
          label: 'Save Profile & Continue',
          type: 'submit',
          variant: 'primary',
          size: 'md'
        })}
      </form>
    </div>

    <!-- Step 2: Organization Context (Optional / Progressive) -->
    <div class="mx-card" style="margin-bottom: 1.5rem;">
      <h3 style="font-size: 1.15rem; font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
        ${renderIcon('building', { size: 20 })} 2. Organization Association
      </h3>
      <p style="color: var(--mx-text-muted); font-size: 0.85rem; margin-bottom: 1.25rem;">
        Are you operating as part of a registered cooperative or agribusiness company?
      </p>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;">
        <button type="button" class="mx-btn mx-btn-outline" onclick="toggleOrgSection('create')" style="padding: 1rem; text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem; height: auto; white-space: normal; line-height: 1.4;">
          <strong style="color: var(--mx-text-heading);">Register New Organization</strong>
          <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Cooperative, Agribusiness or Off-Taker</span>
        </button>
        <button type="button" class="mx-btn mx-btn-outline" onclick="toggleOrgSection('invite')" style="padding: 1rem; text-align: left; display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem; height: auto; white-space: normal; line-height: 1.4;">
          <strong style="color: var(--mx-text-heading);">Join With Invitation Token</strong>
          <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Link account to an existing organization</span>
        </button>
      </div>

      <!-- Create Org Sub-form -->
      <div id="createOrgSection" style="display: none; padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md); margin-bottom: 1rem;">
        <h4 style="margin-bottom: 0.75rem;">New Organization Details</h4>
        <form id="createOrgForm" onsubmit="handleOrgCreate(event)">
          ${renderInput({ id: 'orgName', label: 'Legal Organization Name', placeholder: 'e.g. Zaria Central Cooperative Ltd', required: true })}
          ${renderSelect({
            id: 'orgType',
            label: 'Organization Entity Type',
            options: [
              { value: 'COOPERATIVE', label: 'Agricultural Cooperative Society' },
              { value: 'AGRIBUSINESS', label: 'Agribusiness Commercial Enterprise' },
              { value: 'OFF_TAKER', label: 'Industrial Off-Taker / Grain Mill' },
              { value: 'NGO', label: 'Development Programme / NGO' }
            ]
          })}
          ${renderInput({ id: 'orgRegNo', label: 'Registration / CAC Number', placeholder: 'RC / CAC / COO-...' })}
          ${renderButton({ label: 'Register Organization & Set as Executive', type: 'submit', variant: 'primary', size: 'sm', fullWidth: true })}
        </form>
      </div>

      <!-- Accept Invite Sub-form -->
      <div id="acceptInviteSection" style="display: none; padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-md); margin-bottom: 1rem;">
        <h4 style="margin-bottom: 0.75rem;">Enter Invitation Token</h4>
        <form id="acceptInviteForm" onsubmit="handleInviteAccept(event)">
          ${renderInput({ id: 'inviteToken', label: 'Invitation Token', placeholder: 'inv_...', required: true })}
          ${renderButton({ label: 'Join Organization', type: 'submit', variant: 'primary', size: 'sm', fullWidth: true })}
        </form>
      </div>

      <div id="orgOnboardMsg" style="display: none; margin-bottom: 1rem;"></div>
    </div>

    <!-- Final Launch Bar -->
    <div style="display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; align-items: center; padding-top: 1rem;">
      <a href="/dashboard" class="mx-btn mx-btn-ghost" style="color: var(--mx-text-muted); white-space: normal; text-align: left; height: auto;">
        Skip and continue as Independent Participant &rarr;
      </a>
      ${renderButton({
        label: 'Launch Role Dashboard',
        href: '/dashboard',
        variant: 'accent',
        size: 'lg',
        icon: 'arrow-right',
        iconPosition: 'right'
      })}
    </div>

    <script>
      function toggleOrgSection(type) {
        document.getElementById('createOrgSection').style.display = type === 'create' ? 'block' : 'none';
        document.getElementById('acceptInviteSection').style.display = type === 'invite' ? 'block' : 'none';
      }

      async function handleProfileSubmit(e) {
        e.preventDefault();
        const msg = document.getElementById('profileOnboardMsg');
        msg.style.display = 'none';

        const participantType = document.getElementById('onboardParticipantType').value;
        const operatingLgaOrDistrict = document.getElementById('operatingLga').value;
        const commodityBoxes = document.querySelectorAll('input[name="commodities"]:checked');
        const primaryCommodities = Array.from(commodityBoxes).map(b => b.value);

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/profile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ participantType, operatingLgaOrDistrict, primaryCommodities })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Participant profile successfully saved!</div>';
            msg.style.display = 'block';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }

      async function handleOrgCreate(e) {
        e.preventDefault();
        const msg = document.getElementById('orgOnboardMsg');
        msg.style.display = 'none';

        const legalName = document.getElementById('orgName').value;
        const orgType = document.getElementById('orgType').value;
        const registrationNumber = document.getElementById('orgRegNo').value;

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/organization', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ legalName, orgType, registrationNumber, country: 'Nigeria', stateProvince: 'Kaduna' })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Organization created! You are designated as Executive Member.</div>';
            msg.style.display = 'block';
            document.getElementById('createOrgSection').style.display = 'none';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }

      async function handleInviteAccept(e) {
        e.preventDefault();
        const msg = document.getElementById('orgOnboardMsg');
        msg.style.display = 'none';

        const invitationToken = document.getElementById('inviteToken').value;

        try {
          const token = localStorage.getItem('matip_token');
          const res = await fetch('/api/v1/onboarding/accept-invite', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? ('Bearer ' + token) : ''
            },
            body: JSON.stringify({ invitationToken })
          });
          const data = await res.json();
          if (data.success) {
            msg.innerHTML = '<div class="mx-alert mx-alert-success">Successfully joined organization!</div>';
            msg.style.display = 'block';
            document.getElementById('acceptInviteSection').style.display = 'none';
          } else {
            msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + data.error + '</div>';
            msg.style.display = 'block';
          }
        } catch (ex) {
          msg.innerHTML = '<div class="mx-alert mx-alert-danger">' + ex.message + '</div>';
          msg.style.display = 'block';
        }
      }
    </script>
  `;
  return renderAuthShell('Complete Onboarding', content);
}
