function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function blendRgbaOnBg(fgRgba, bgHex) {
  const [br, bg, bb] = hexToRgb(bgHex);
  const [fr, fg, fb, a] = fgRgba;
  const r = Math.round(fr * a + br * (1 - a));
  const g = Math.round(fg * a + bg * (1 - a));
  const b = Math.round(fb * a + bb * (1 - a));
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Exact token values matching src/index.css
const LIGHT_BG = '#FFFFFF';
const LIGHT_SURFACE = '#FFFFFF';
const LIGHT_TEXT = '#0A0A0A';
const LIGHT_MUTED = blendRgbaOnBg([10, 10, 10, 0.65], LIGHT_SURFACE);
const LIGHT_ACCENT_TINT = blendRgbaOnBg([135, 206, 235, 0.22], LIGHT_SURFACE);

const DARK_BG = '#0A0A0A';
const DARK_SURFACE = '#141414';
const DARK_TEXT = '#FFFFFF';
const DARK_MUTED = blendRgbaOnBg([255, 255, 255, 0.72], DARK_SURFACE);
const DARK_ACCENT_TINT = blendRgbaOnBg([135, 206, 235, 0.18], DARK_SURFACE);

const ACCENT = '#87CEEB';
const ON_ACCENT = '#0A0A0A';
const DANGER = '#DC2626';

const PAIRS = [
  { name: 'Light: text on bg (--text on --bg)', fg: LIGHT_TEXT, bg: LIGHT_BG, min: 4.5 },
  { name: 'Light: text on surface (--text on --surface)', fg: LIGHT_TEXT, bg: LIGHT_SURFACE, min: 4.5 },
  { name: 'Light: muted on surface (--muted on --surface)', fg: LIGHT_MUTED, bg: LIGHT_SURFACE, min: 4.5 },
  { name: 'Light: text on accent-tint (--text on --accent-tint)', fg: LIGHT_TEXT, bg: LIGHT_ACCENT_TINT, min: 4.5 },
  { name: 'Both: on-accent on accent (#0A0A0A on #87CEEB)', fg: ON_ACCENT, bg: ACCENT, min: 4.5 },
  { name: 'Both: hover primary (#FFFFFF on #0A0A0A)', fg: '#FFFFFF', bg: '#0A0A0A', min: 4.5 },
  { name: 'Both: danger button (#FFFFFF on #DC2626)', fg: '#FFFFFF', bg: DANGER, min: 4.5 },
  { name: 'Light: danger text on surface (#DC2626 on #FFFFFF)', fg: DANGER, bg: LIGHT_SURFACE, min: 4.5 },
  { name: 'Dark: text on bg (#FFFFFF on #0A0A0A)', fg: DARK_TEXT, bg: DARK_BG, min: 4.5 },
  { name: 'Dark: text on surface (#FFFFFF on #141414)', fg: DARK_TEXT, bg: DARK_SURFACE, min: 4.5 },
  { name: 'Dark: muted on surface (--muted on #141414)', fg: DARK_MUTED, bg: DARK_SURFACE, min: 4.5 },
  { name: 'Dark: text on accent-tint (--text on --accent-tint)', fg: DARK_TEXT, bg: DARK_ACCENT_TINT, min: 4.5 },
  { name: 'Dark: accent on surface (#87CEEB on #141414)', fg: ACCENT, bg: DARK_SURFACE, min: 4.5 },
  { name: 'Dark: accent on bg (#87CEEB on #0A0A0A)', fg: ACCENT, bg: DARK_BG, min: 4.5 },
];

let failed = false;
for (const p of PAIRS) {
  const ratio = contrastRatio(p.fg, p.bg);
  const ok = ratio >= p.min;
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${ratio.toFixed(2)}:1 (min ${p.min}:1) - ${p.name}`);
}
if (failed) process.exit(1);
