import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function readUiSources(directory: string): string[] {
  const sources: string[] = [];
  const visit = (path: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.next') continue;
      const fullPath = join(path, entry.name);
      if (entry.isDirectory()) visit(fullPath);
      else if (/\.tsx?$/.test(entry.name) && entry.name !== 'route.ts') sources.push(readFileSync(fullPath, 'utf8'));
    }
  };
  visit(directory);
  return sources;
}

const uiSources = [
  ...readUiSources('./app'),
  ...readUiSources('./contexts'),
  ...readUiSources('./universal-chat'),
].join('\n');

const config: Config = {
  content: [{ raw: uiSources, extension: 'tsx' }],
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
