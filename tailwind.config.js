/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: '#F7F7F5',
        surface: '#FFFFFF',
        ink: '#181A18',
        muted: '#575B56',
        border: '#E2E4E0',
        forest: {
          DEFAULT: '#1E3A2F',
          hover: '#162C23',
          soft: '#ECF3EF',
        },
      },
    },
  },
  plugins: [],
};
