/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        auren: {
          bg: '#FBFBF9',
          surface: '#FFFFFF',
          subtle: '#F4F5F0',
          border: '#E8EAE3',
          charcoal: '#1A1D1A',
          muted: '#6B7268',
          green: {
            50: '#F0F6F2',
            100: '#DCEBE1',
            500: '#2A7A4D',
            600: '#1F613B',
            700: '#164B2D',
          },
          cream: '#F7F6F0',
          accent: '#EBF4EE',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
