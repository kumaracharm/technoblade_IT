/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blueprint: {
          bg: '#0B3B75',
          dark: '#07264d',
          grid: 'rgba(255, 255, 255, 0.08)',
          line: '#FFFFFF',
          lineDim: 'rgba(255, 255, 255, 0.25)',
          panel: 'rgba(7, 38, 77, 0.88)',
          border: 'rgba(255, 255, 255, 0.4)',
          borderStrong: '#FFFFFF',
          glass: 'rgba(11, 59, 117, 0.12)',
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        cad: ['"Share Tech Mono"', 'ui-monospace', 'monospace']
      }
    },
  },
  plugins: [],
}
