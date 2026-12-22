/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        tg: {
          bg: '#0b1120',
          card: '#131c31',
          card2: '#1a2640',
          border: '#24324d',
          accent: '#2ea6ff',
          muted: '#8ea0bc',
        },
      },
    },
  },
  plugins: [],
};
