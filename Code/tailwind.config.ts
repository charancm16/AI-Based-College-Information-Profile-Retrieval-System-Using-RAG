import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#05070B',
          900: '#07090D',
          850: '#0B0F17',
          800: '#101622',
          700: '#192233',
        },
        ivory: {
          50: '#F8F6F1',
          100: '#EFECE3',
          300: '#C8C4BA',
          500: '#939BAE',
        },
        amber: {
          solar: '#E0A44B',
          bright: '#F4C16D',
          deep: '#A57128',
        },
        signal: {
          teal: '#2EC4B6',
          cyan: '#5CE1D3',
        },
      },
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
