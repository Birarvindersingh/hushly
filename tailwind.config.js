export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Segoe UI Variable"', '-apple-system', 'Roboto', 'system-ui', 'sans-serif'] },
      colors: {
        mark: '#7C9CF5',
        zinc: { 50: '#F7F8FC', 100: '#ebeef6', 200: '#dde2ee', 300: '#c3cbdd', 400: '#939db6', 500: '#606b87', 600: '#475170', 700: '#333d5c', 800: '#222b48', 900: '#171f3a', 950: '#111936' },
        brand: { 50: '#EEF3FF', 100: '#dfe8fd', 200: '#cbd8fb', 500: '#7C9CF5', 600: '#111936', 700: '#111936', 800: '#111936', 900: '#111936' },
      },
      borderRadius: { lg: '0.75rem', xl: '1rem', '2xl': '1.5rem' },
    },
  },
  plugins: [],
};
