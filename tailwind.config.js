/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1F6FB2',
          dark: '#164E7A',
        },
        correct: '#2E7D32',
        wrong: '#B91C1C',
        surface: '#F8FAFC',
        ink: '#1F2937',
        muted: '#64748B',
        line: '#CBD5E1',
      },
    },
  },
  plugins: [],
};
