/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Archivo Black"', '"Arial Black"', 'Impact', 'sans-serif'],
        grotesk: ['"Bricolage Grotesque"', 'sans-serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: {
          950: '#050505',
          900: '#0a0a0a',
          800: '#141414',
          700: '#1e1e1e',
          600: '#2a2a2a',
          500: '#3a3a3a',
        },
        pink: {
          DEFAULT: '#ff3d8b',
          light:   '#ff7ab0',
          dark:    '#d42a6e',
          glow:    '#ff3d8b38',
        },
        cyan: {
          DEFAULT: '#2ee6ff',
          light:   '#7af0ff',
          dark:    '#12b8d4',
          glow:    '#2ee6ff38',
        },
        acid: {
          DEFAULT: '#ffe23d',
          dark:    '#d4b800',
        },
        paper: {
          DEFAULT: '#f5f5f0',
          dim:     '#c9c9c0',
        },
        event: {
          red:    '#ff4d4d',
          orange: '#ff9a3d',
          yellow: '#ffe23d',
          green:  '#3dff9a',
          blue:   '#2ee6ff',
          purple: '#b06bff',
          pink:   '#ff3d8b',
        },
      },
      borderRadius: {
        'none': '0',
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'hard':      '6px 6px 0 #ff3d8b',
        'hard-cyan': '6px 6px 0 #2ee6ff',
        'hard-ink':  '6px 6px 0 #0a0a0a',
        'hard-sm':   '3px 3px 0 #ff3d8b',
        'card':      '0 4px 24px rgba(0,0,0,0.55)',
        'card-hover':'0 10px 44px rgba(0,0,0,0.65)',
      },
    },
  },
  plugins: [],
}
