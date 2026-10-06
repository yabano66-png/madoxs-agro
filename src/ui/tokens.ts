/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Centralized Design System Tokens
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Defines the enterprise visual tokens for:
 * - Colors (Agricultural Green, Financial Slate, Semantic Status)
 * - Typography (Hierarchies, Data/Numeric Monospace)
 * - Spacing & Sizing Scales
 * - Radii, Elevations & Shadows
 * - Motion & Transitions
 * - Breakpoints & Touch Targets
 */

export const DESIGN_TOKENS = {
  // ==========================================
  // 1. COLOR SYSTEM (SEMANTIC & THEMATIC)
  // ==========================================
  colors: {
    // Brand & Agricultural Identity
    brand: {
      primary: '#143d2b',        // Deep Evergreen / Canopy (Madox Core)
      primaryHover: '#0f2f21',
      primaryActive: '#0a2117',
      primaryLight: '#235940',
      primarySurface: '#f0f7f3',  // Subtle green tint for highlights
      accent: '#38a169',         // Vibrant Growth Green
      accentHover: '#2f855a',
      accentLight: '#9ae6b4',
      gold: '#c0841d',           // Harvest Gold / Commodity Wheat
      goldLight: '#fef3c7',
    },

    // Enterprise Neutral & Surface Layering
    neutral: {
      bgApp: '#f8fafc',          // Modern slate-50 background
      surface: '#ffffff',        // Crisp white card/container
      surfaceElevated: '#ffffff',
      surfaceMuted: '#f1f5f9',    // Slate-100 for table headers/dividers
      borderSubtle: '#e2e8f0',   // Slate-200 border
      borderStrong: '#cbd5e1',   // Slate-300 border for inputs
      textHeading: '#0f172a',    // Slate-900 high-contrast
      textBody: '#334155',       // Slate-700 primary reading text
      textMuted: '#64748b',      // Slate-500 secondary notes
      textDisabled: '#94a3b8',   // Slate-400
    },

    // Semantic Status Tokens (Accessible WCAG AA/AAA compliant)
    status: {
      success: {
        text: '#166534',
        bg: '#dcfce7',
        border: '#86efac',
        solid: '#22c55e',
      },
      warning: {
        text: '#854d0e',
        bg: '#fef9c3',
        border: '#fde047',
        solid: '#eab308',
      },
      danger: {
        text: '#991b1b',
        bg: '#fee2e2',
        border: '#fca5a5',
        solid: '#ef4444',
      },
      info: {
        text: '#1e40af',
        bg: '#dbeafe',
        border: '#93c5fd',
        solid: '#3b82f6',
      },
      neutral: {
        text: '#475569',
        bg: '#f1f5f9',
        border: '#cbd5e1',
        solid: '#64748b',
      },
    },

    // Interaction & Focus
    focus: {
      ring: 'rgba(56, 161, 105, 0.45)', // 3px semi-transparent ring
      border: '#38a169',
    },
  },

  // ==========================================
  // 2. TYPOGRAPHY HIERARCHY
  // ==========================================
  typography: {
    fontFamilies: {
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      mono: '"SF Mono", "Segoe UI Mono", "Roboto Mono", Menlo, Consolas, monospace',
    },
    scales: {
      display: { fontSize: '2.5rem', lineHeight: '1.2', fontWeight: '800', letterSpacing: '-0.025em' },
      h1: { fontSize: '2rem', lineHeight: '1.25', fontWeight: '700', letterSpacing: '-0.02em' },
      h2: { fontSize: '1.5rem', lineHeight: '1.3', fontWeight: '700', letterSpacing: '-0.015em' },
      h3: { fontSize: '1.25rem', lineHeight: '1.4', fontWeight: '600', letterSpacing: '-0.01em' },
      h4: { fontSize: '1.05rem', lineHeight: '1.45', fontWeight: '600', letterSpacing: '0' },
      body: { fontSize: '0.9375rem', lineHeight: '1.5', fontWeight: '400' },
      bodySmall: { fontSize: '0.84375rem', lineHeight: '1.45', fontWeight: '400' },
      caption: { fontSize: '0.75rem', lineHeight: '1.4', fontWeight: '500', letterSpacing: '0.02em' },
      dataEmphasis: { fontSize: '1.75rem', lineHeight: '1.2', fontWeight: '800', fontVariantNumeric: 'tabular-nums' },
    },
  },

  // ==========================================
  // 3. SPACING SCALE (8-POINT SYSTEM)
  // ==========================================
  spacing: {
    '3xs': '0.125rem', // 2px
    '2xs': '0.25rem',  // 4px
    xs: '0.5rem',      // 8px
    sm: '0.75rem',     // 12px
    md: '1rem',        // 16px
    lg: '1.5rem',      // 24px
    xl: '2rem',        // 32px
    '2xl': '2.5rem',   // 40px
    '3xl': '3rem',     // 48px
    '4xl': '4rem',     // 64px
  },

  // ==========================================
  // 4. BORDER RADII
  // ==========================================
  radii: {
    none: '0',
    xs: '0.25rem',     // 4px (badges, tiny tags)
    sm: '0.375rem',    // 6px (inputs, small buttons)
    md: '0.5rem',      // 8px (standard cards, modal buttons)
    lg: '0.75rem',     // 12px (major panels, summary cards)
    xl: '1rem',        // 16px (dialogs, top containers)
    full: '9999px',    // pills, avatars
  },

  // ==========================================
  // 5. SHADOWS & ELEVATION
  // ==========================================
  shadows: {
    none: 'none',
    xs: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    sm: '0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px -1px rgba(0, 0, 0, 0.06)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
    floating: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  },

  // ==========================================
  // 6. MOTION & TRANSITIONS
  // ==========================================
  transitions: {
    fast: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
    normal: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    slow: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },

  // ==========================================
  // 7. RESPONSIVE BREAKPOINTS
  // ==========================================
  breakpoints: {
    sm: '640px',   // Mobile landscape
    md: '768px',   // Tablets
    lg: '1024px',  // Small desktop / iPad Pro
    xl: '1280px',  // Standard enterprise desktop
    '2xl': '1536px' // High-density screens
  },

  // ==========================================
  // 8. ACCESSIBILITY & CONTRAST
  // ==========================================
  a11y: {
    minTouchTarget: '44px',
    focusRingWidth: '3px',
    highContrastThreshold: '4.5:1',
  }
} as const;

export type DesignTokens = typeof DESIGN_TOKENS;
