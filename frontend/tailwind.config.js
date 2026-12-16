/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070d1b',
          900: '#0b1426',
          800: '#111d35',
          700: '#192949',
        },
      },
    },
  },
  plugins: [],
};
