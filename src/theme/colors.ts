/**
 * Rekore Design System — Central Theme
 * =====================================
 * Font: Roboto
 *
 * Primary Colors:
 *   - Forest Green  → #4D8D40  (buttons, CTAs, active states, icons)
 *   - Deep Forest   → #1A3124  (header bg, dark text, nav header)
 *
 * Secondary Colors:
 *   - Lime Yellow   → #C0D44C  (accents, badges, highlights)
 *   - Sage Light    → #E5EDC4  (soft backgrounds, card bottoms, tags)
 *
 * Neutrals:
 *   - White         → #FFFFFF
 *   - Page BG       → #F5F6F8
 *   - Border Light  → #E5EDC4  (reuse sage light for borders)
 *   - Text Primary  → #111827  (main body text)
 *   - Text Secondary→ #5F6368  (muted / subtitle text)
 *   - Text Muted    → #9CA3AF  (placeholder text)
 *   - Danger        → #EF4444
 *   - Warning       → #F59E0B
 */

export const C = {
  // ── Primary ──────────────────────────────────────────────────────────────
  primary: '#4D8D40',          // Forest green — main action color
  primaryDark: '#1A3124',      // Deep forest — header, dark surfaces

  // ── Secondary ────────────────────────────────────────────────────────────
  secondary: '#C0D44C',        // Lime yellow — accents, highlights, badges
  secondaryLight: '#E5EDC4',   // Sage light — soft card bgs, tags, borders

  // ── Derived / tints (keep consistent with above) ─────────────────────────
  primaryMid: '#406550',       // Mid green — hover states, subtle borders
  headerBg: '#11301E',         // Slightly darker header variant

  // ── Surfaces ─────────────────────────────────────────────────────────────
  white: '#FFFFFF',
  pageBg: '#F5F6F8',           // Main page background
  cardBg: '#FFFFFF',           // Card background
  inputBg: '#F9FBF7',          // Input field background (sage-tinted white)
  surface2: '#F5F8EC',         // Subtle sage-tinted surface

  // ── Text ─────────────────────────────────────────────────────────────────
  textPrimary: '#111827',      // Main readable text
  textSecondary: '#1A3124',    // Dark green secondary text (headings)
  textMuted: '#5F6368',        // Muted / subtitle text
  textPlaceholder: '#9CA3AF',  // Input placeholders
  textOnPrimary: '#FFFFFF',    // Text on primary-colored backgrounds
  textOnDark: '#FFFFFF',       // Text on dark backgrounds

  // ── Borders ──────────────────────────────────────────────────────────────
  border: '#E5EDC4',           // Main border — sage light
  borderMid: '#C0D44C',        // Emphasized border — lime yellow
  borderDark: '#4D8D40',       // Strong border — primary green
  divider: '#E5EDC4',

  // ── Status ───────────────────────────────────────────────────────────────
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#4D8D40',          // Alias of primary for success states

  // ── Activity indicators / loaders ────────────────────────────────────────
  spinner: '#4D8D40',
} as const;

export type ColorKey = keyof typeof C;
