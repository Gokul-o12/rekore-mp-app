/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,ts,tsx}', './src/**/*.{js,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#00B47D', // Modern, fresh Green (E-learning style)
        primaryLight: '#E6F8F2',
        secondary: '#1E293B', // Dark slate for headings
        surface: '#FFFFFF',
        bg: '#F8FAFC', // Very light gray-blue background
        border: '#E2E8F0',
        muted: '#64748B', // Soft gray for body text
        danger: '#EF4444',
        success: '#10B981',
        warning: '#F59E0B',
      },
      fontFamily: {
        sans: ['Roboto_400Regular', 'System'],
      },
    },
  },
  plugins: [],
};
