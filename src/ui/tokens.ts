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
      primary: '#123C32',        // Deep forest green (Madox Core)
      primaryHover: '#0C2B24',
      primaryActive: '#081D18',
      primaryLight: '#1A4F43',
      primarySurface: '#E7F5EC',  // Light green tint for highlights
      forest: '#123C32',         // Deep forest green
      emerald: '#15966A',        // Emerald green
      lightGreen: '#E7F5EC',     // Light green
      accent: '#15966A',         // Emerald green (Growth & action)
      accentHover: '#0D6848',
      accentLight: '#E7F5EC',
      gold: '#D9A441',           // Harvest Gold / Commodity Wheat
      goldLight: '#FEF7E6',
      blue: '#438BEB',           // Financial / Intelligence Blue
      blueLight: '#EFF8FF',
      orange: '#F28C45',         // Operational / Logistics Orange
      orangeLight: '#FFF4ED',
      purple: '#8B6BD6',         // Analytics / Compliance Purple
      purpleLight: '#F4F0FD',
    },

    // Enterprise Neutral & Surface Layering
    neutral: {
      bgApp: '#F7F6F0',          // Main application warm background
      surface: '#FFFFFF',        // Crisp white card / container
      surfaceElevated: '#FFFFFF',
      surfaceMuted: '#F1F5F2',    // Secondary surface / table headers
      borderSubtle: '#E4E9E5',   // Subtle border
      borderStrong: '#CBD5E1',   // Input / active border
      textHeading: '#172B4D',    // Primary high-contrast text
      textBody: '#172B4D',       // Primary reading text
      textSecondary: '#667085',  // Secondary explanatory text
      textMuted: '#98A2B3',      // Muted metadata text
      textDisabled: '#98A2B3',   // Disabled text
    },

    // Semantic Status Tokens (Accessible WCAG AA/AAA compliant)
    status: {
      success: {
        text: '#087443',
        bg: '#E7F5EC',
        border: '#A3E0C1',
        solid: '#15966A',
      },
      warning: {
        text: '#93530E',
        bg: '#FEF7E6',
        border: '#FAD98D',
        solid: '#D9A441',
      },
      danger: {
        text: '#B42318',
        bg: '#FEE4E2',
        border: '#FDA29B',
        solid: '#D92D20',
      },
      info: {
        text: '#175CD3',
        bg: '#EFF8FF',
        border: '#B2DDFF',
        solid: '#438BEB',
      },
      neutral: {
        text: '#667085',
        bg: '#F1F5F2',
        border: '#E4E9E5',
        solid: '#98A2B3',
      },
    },

    // Interaction & Focus
    focus: {
      ring: 'rgba(21, 150, 106, 0.25)', // 3px subtle emerald ring
      border: '#15966A',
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
