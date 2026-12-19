export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#eef4f0', 100: '#d6e3d9', 200: '#b3cbb9',
          300: '#8aaf93', 400: '#5f916e', 500: '#2e5c3f',
          600: '#234a31', 700: '#1a3a2e', 800: '#142a21', 900: '#0c1a14'
        },
        cream: { 50: '#fdfbf7', 100: '#faf7f2', 200: '#f5ede0', 300: '#ede0cc' },
        charcoal: { 400: '#6b6b6b', 500: '#4a4a4a', 700: '#2a2a2a', 900: '#111111' },
        earth: { 200: '#e8d5b7', 300: '#d4b483', 400: '#c6a06f', 500: '#b8935a', 600: '#a17f4a', 700: '#8b6f47' }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Oswald', '"Playfair Display"', 'Georgia', 'serif']
      },
      animation: {
        'fade-up': 'fadeUp 0.6s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out'
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(20px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } }
      }
    },
  },
  plugins: [],
};
