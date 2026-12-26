import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './contexts/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './universal-chat/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#22d3ee',
          foreground: '#e5e7eb',
        },
        neural: {
          DEFAULT: '#8b5cf6',
          foreground: '#f5f3ff',
        },
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
