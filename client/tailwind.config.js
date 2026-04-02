/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          teal: '#0f766e',
          tealDark: '#0b5f59',
          mint: '#99f6e4',
          cream: '#f7f4ed',
          gold: '#f4c95d',
          slate: '#1f2937'
        }
      },
      boxShadow: {
        soft: '0 10px 35px rgba(15, 118, 110, 0.15)'
      }
    }
  },
  plugins: []
};
