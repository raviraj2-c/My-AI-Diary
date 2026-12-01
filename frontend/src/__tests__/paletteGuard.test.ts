import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...walk(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

// Allow new design tokens (primary-*, lavender, sage, peach, surface-subtle),
// gradients, backdrop-blur, shadow-soft, and dark: utilities.
// Keep raw Tailwind palette leaks (sky-*, indigo-*, gray-*, bg-white/bg-black/text-black) forbidden.
const FORBIDDEN_CLASSES = [
  { name: 'sky-* palette leak', regex: /\b(bg|text|border|ring|fill|stroke|from|to|via)-sky-\d+\b/g },
  { name: 'bg-white', regex: /\bbg-white\b/g },
  { name: 'bg-black', regex: /\bbg-black\b/g },
  { name: 'text-black', regex: /\bbg-transparent\b|\btext-black\b/g },
  { name: 'off-palette color', regex: /\b(bg|text|border|ring)-(indigo|purple|amber|rose|emerald|teal|slate|stone|zinc|neutral|gray)-[0-9]{2,3}\b/g },
];

const TEXT_WHITE_ALLOWED = new Set([
  'components/ui/Button.tsx',
  'components/ui/Display.tsx',
  'components/ui/Overlays.tsx',
  'components/common/Header.tsx',
  'components/common/Sidebar.tsx',
  'components/common/SOSButton.tsx',
  'components/Diary/MediaGallery.tsx',
  'pages/CalmPage.tsx',
  'pages/HappyBox.tsx',
]);

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Design System: Palette Guard, Emoji Guard & WCAG Contrast', () => {
  it('uses semantic design tokens without raw Tailwind color leaks or UI emojis', () => {
    const files = walk(SRC_ROOT);
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(SRC_ROOT, file).replace(/\\/g, '/');
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        for (const rule of FORBIDDEN_CLASSES) {
          if (rule.name === 'text-black' && !/\btext-black\b/.test(line)) continue;
          if (rule.regex.test(line)) {
            violations.push(`${rel}:${idx + 1} (${rule.name})`);
          }
          rule.regex.lastIndex = 0;
        }
        if (/\btext-white\b/.test(line) && !/bg-danger|bg-ink|hover:bg-ink|coverClass:|bg-primary-|to-primary-|from-ink/.test(line) && !TEXT_WHITE_ALLOWED.has(rel)) {
          violations.push(`${rel}:${idx + 1} (text-white)`);
        }
        if ((rel.startsWith('components/') || rel.startsWith('pages/')) && EMOJI_RE.test(line)) {
          violations.push(`${rel}:${idx + 1} (emoji)`);
        }
      });
    }

    expect(violations).toEqual([]);
  });

  it('meets WCAG AA (>= 4.5:1) contrast for light and dark design token pairs', () => {
    const lum = (hex: string) => {
      const c = hex.replace('#', '');
      const rgb = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
      const lin = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    };
    const ratio = (a: string, b: string) => {
      const la = lum(a);
      const lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };

    // Light mode pairs
    expect(ratio('#111827', '#FAF9F6')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#111827', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#4B5563', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#0F172A', '#87CEEB')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#FFFFFF', '#DC2626')).toBeGreaterThanOrEqual(4.5);

    // Dark mode pairs
    expect(ratio('#F3F4F6', '#0F1419')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#F3F4F6', '#182026')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#9CA3AF', '#182026')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#87CEEB', '#0F1419')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#87CEEB', '#182026')).toBeGreaterThanOrEqual(4.5);
  });
});
