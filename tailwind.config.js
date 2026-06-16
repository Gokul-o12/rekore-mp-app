/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,ts,tsx}', './src/**/*.{js,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // ── Primary ──────────────────────────────────────────────────
        primary: '#4D8D40',        // Forest green — buttons, CTAs, icons
        'primary-dark': '#1A3124', // Deep forest — headers, dark surfaces
        'primary-mid': '#406550',  // Mid green — hover states

        // ── Secondary ────────────────────────────────────────────────
        secondary: '#C0D44C',      // Lime yellow — accents, badges
        'secondary-light': '#E5EDC4', // Sage light — card bgs, borders

        // ── Surfaces & Backgrounds ────────────────────────────────────
        surface: '#FFFFFF',
        'surface-2': '#F5F8EC',
        'page-bg': '#F5F6F8',
        'input-bg': '#F9FBF7',

        // ── Text ─────────────────────────────────────────────────────
        'text-primary': '#111827',
        'text-secondary': '#1A3124',
        'text-muted': '#5F6368',
        'text-placeholder': '#9CA3AF',

        // ── Borders ──────────────────────────────────────────────────
        border: '#E5EDC4',
        'border-mid': '#C0D44C',

        // ── Status ───────────────────────────────────────────────────
        danger: '#EF4444',
        warning: '#F59E0B',
        success: '#4D8D40',
      },
      fontFamily: {
        sans: ['Roboto_400Regular', 'System'],
        medium: ['Roboto_500Medium', 'System'],
        bold: ['Roboto_700Bold', 'System'],
      },
    },
  },
  plugins: [],
};
