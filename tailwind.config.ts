import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './contexts/**/*.{js,ts,jsx,tsx,mdx}',
    './universal-chat/**/*.{js,ts,jsx,tsx,mdx}',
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
