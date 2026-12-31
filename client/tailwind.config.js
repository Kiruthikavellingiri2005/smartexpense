/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0A0F0D',
          soft: '#16201C',
          muted: '#4B5A53',
        },
        forest: {
          950: '#041A10',
          900: '#052E16',
          800: '#064E3B',
          700: '#065F46',
          600: '#047857',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        // Keep subtle navy/brandBlue aliases mapped cleanly so any utility stays harmonious
        navy: {
          950: '#041A10',
          900: '#0A0F0D',
          800: '#052E16',
          700: '#064E3B',
          600: '#065F46',
        },
        brandBlue: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        heading: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(5, 46, 22, 0.05), 0 10px 30px rgba(10, 15, 13, 0.04)',
        cardHover: '0 10px 28px rgba(5, 46, 22, 0.11), 0 20px 44px rgba(16, 185, 129, 0.12)',
        glass: '0 8px 32px rgba(0, 0, 0, 0.25)',
      },
    },
  },
  plugins: [],
};
