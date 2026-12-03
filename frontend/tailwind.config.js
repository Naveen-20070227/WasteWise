/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        charcoal: {
          950: '#080c0a',
          900: '#0c110f',
          850: '#101714',
          800: '#151f1b',
          700: '#1e2c26',
        },
        forest: {
          950: '#0a1f16',
          900: '#122e22',
          800: '#194030',
          700: '#215641',
          600: '#2b7054',
          500: '#398f6b',
        },
      },
      boxShadow: {
        glass: '0 10px 35px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
      },
    },
  },
  plugins: [],
}
