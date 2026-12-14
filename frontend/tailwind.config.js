/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lexora: {
          navy: '#101B33',
          'navy-light': '#182747',
          royal: '#243B64',
          'royal-hover': '#1D3154',
          bg: '#F5F7FA',
          gold: '#C6A15B',
          'gold-light': '#D9BA7C',
          'gold-soft': '#F8F3E8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 27, 51, 0.06), 0 1px 2px -1px rgba(16, 27, 51, 0.04)',
        elevated: '0 10px 25px -5px rgba(16, 27, 51, 0.08), 0 8px 10px -6px rgba(16, 27, 51, 0.04)',
      },
    },
  },
  plugins: [],
};
