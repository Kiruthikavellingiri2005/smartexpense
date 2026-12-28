/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071529',
          900: '#0B1F3A',
          800: '#102A4C',
          700: '#173A66',
          600: '#1F4E87',
        },
        brandBlue: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 31, 58, 0.05), 0 6px 20px rgba(37, 99, 235, 0.04)',
        cardHover: '0 4px 10px rgba(11, 31, 58, 0.08), 0 12px 28px rgba(37, 99, 235, 0.08)',
      },
    },
  },
  plugins: [],
};
