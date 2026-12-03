/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 50: '#eef2f8', 100: '#d5deec', 600: '#2c4472', 700: '#1f3460', 800: '#172a4f', 900: '#0f1d3a' },
        paper: '#faf8f3',
        accent: { 100: '#fbeccd', 500: '#c8891a', 600: '#a8700f' },
      },
      fontFamily: { serif: ['Georgia', 'Cambria', 'serif'] },
    },
  },
  plugins: [],
};
