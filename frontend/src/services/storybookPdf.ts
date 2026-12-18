/**
 * Storybook PDF renderer.
 *
 * Every page is laid out as real HTML (so Hindi / Devanagari is shaped correctly),
 * paginated by measuring the DOM, rasterised with html2canvas and placed on an A4 page.
 * All text is inserted with textContent (never innerHTML), so story text can't inject markup.
 */
import type { StorybookExport, StorybookChapter } from '../types';

type Theme = StorybookExport['theme'];

/** A4 at 96 dpi. */
const PAGE_W = 794;
const PAGE_H = 1123;
const RENDER_SCALE = 1.5;
const JPEG_QUALITY = 0.82;

const PHOTOS = {
  lake: '/images/calm-lake.webp',
  mountain: '/images/calm-water.webp',
  valley: '/images/home-day.webp',
  sunset: '/images/home-sunrise.webp',
  forest: '/images/home-forest.webp',
} as const;
type PhotoKey = keyof typeof PHOTOS;

interface ThemeStyle {
  accent: string;
  tint: string;
  cover: PhotoKey;
  label: string;
}

const THEMES: Record<Theme, ThemeStyle> = {
  romantic: { accent: '#B4536A', tint: '#FBEFF2', cover: 'sunset', label: 'A Romantic Story' },
  dramatic: { accent: '#0369A1', tint: '#EAF5FB', cover: 'mountain', label: 'A Dramatic Story' },
  adventure: { accent: '#2F7D5B', tint: '#ECF6F0', cover: 'valley', label: 'An Adventure' },
  mystery: { accent: '#5B4B8A', tint: '#F1EEF8', cover: 'forest', label: 'A Mystery' },
  comedy: { accent: '#C27C0E', tint: '#FDF5E6', cover: 'lake', label: 'A Lighthearted Story' },
};

const STRINGS = {
  en: {
    themes: { romantic: 'A Romantic Story', dramatic: 'A Dramatic Story', adventure: 'An Adventure', mystery: 'A Mystery', comedy: 'A Lighthearted Story' } as Record<Theme, string>,
    journey: (n: string) => `A journey of ${n}`,
    forYou: 'For you',
    dedication: 'For every quiet morning, every hard night, and every small step in between. These pages are your own words, gently retold.',
    chapter: 'Chapter', chapters: 'Chapters', words: 'Words', minRead: 'Min read',
    privateNote: 'Private storybook created with MindDiary. Keep it safe, share it only if you want to.',
    inside: 'Inside this book', contents: 'Contents',
    theEnd: 'The End', continues: 'Every page you write adds a new chapter. Your story continues.',
  },
  hi: {
    themes: { romantic: 'एक प्रेम कहानी', dramatic: 'एक नाटकीय कहानी', adventure: 'एक रोमांचक सफ़र', mystery: 'एक रहस्य', comedy: 'एक हल्की-फुल्की कहानी' } as Record<Theme, string>,
    journey: (n: string) => `${n} का सफ़र`,
    forYou: 'आपके लिए',
    dedication: 'हर शांत सुबह, हर कठिन रात और उनके बीच के हर छोटे कदम के लिए। ये पन्ने आपके ही शब्द हैं, कोमलता से दोबारा कहे गए।',
    chapter: 'अध्याय', chapters: 'अध्याय', words: 'शब्द', minRead: 'मिनट पढ़ाई',
    privateNote: 'MindDiary से बनी निजी कहानी-पुस्तक। इसे सुरक्षित रखें, चाहें तभी साझा करें।',
    inside: 'इस पुस्तक में', contents: 'विषय-सूची',
    theEnd: 'समाप्त', continues: 'आप जो भी पन्ना लिखते हैं, वह एक नया अध्याय जोड़ता है। आपकी कहानी जारी है।',
  },
};
let L = STRINGS.en;

/** Chapter header photos rotate through this order, starting after the cover photo. */
const CHAPTER_PHOTO_ORDER: PhotoKey[] = ['lake', 'valley', 'forest', 'mountain', 'sunset'];

const INK = '#1F2430';
const MUTED = '#6B7280';
const PAPER = '#FBF8F3';
const SERIF = "'Lora', 'Noto Sans Devanagari', Georgia, serif";
const SANS = "'Inter', 'Noto Sans Devanagari', system-ui, sans-serif";

export interface StoryChapterText {
  number: number;
  title: string;
  paragraphs: string[];
}

// ---------------------------------------------------------------------------
// Text helpers (exported for tests)
// ---------------------------------------------------------------------------

/** Converts stored chapter content (sanitised HTML and/or light markdown) into plain paragraphs. */
export function toParagraphs(content: string): string[] {
  let text = String(content || '');
  // Only parse as HTML when it contains real formatting tags (stored rich text); prose such as
  // "I wrote <ideas> down" stays plain text.
  if (/<\/?(p|div|br|h[1-6]|ul|ol|li|strong|b|em|i|u|blockquote|span)(\s[^>]*)?\/?>/i.test(text)) {
    text = text
      .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
      .replace(/<br\s*\/?>/gi, '\n');
    const doc = new DOMParser().parseFromString(`<body>${text}</body>`, 'text/html');
    text = doc.body.textContent || '';
  }
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|\s)[*_](\S.*?\S|\S)[*_](?=\s|$|[.,!?;:])/g, '$1$2')
    .split(/\n\s*\n|\n/)
    .map((p) => p.replace(/^#{1,6}\s+/, '').replace(/\s+/g, ' ').trim())
    .filter((p) => p && !/^-{3,}$/.test(p));
}

/** Builds chapter text from structured chapters, or parses the markdown in generatedContent. */
export function extractStoryChapters(storybook: Pick<StorybookExport, 'chapters' | 'generatedContent'>): StoryChapterText[] {
  if (Array.isArray(storybook.chapters) && storybook.chapters.length > 0) {
    return storybook.chapters
      .map((ch: StorybookChapter, i: number) => ({
        number: Number.isInteger(ch.chapterNumber) && (ch.chapterNumber as number) > 0 && (ch.chapterNumber as number) <= 999 ? (ch.chapterNumber as number) : i + 1,
        title: toParagraphs(ch.title || '')[0] || `Chapter ${i + 1}`,
        paragraphs: toParagraphs(ch.content || ''),
      }))
      .filter((ch) => ch.paragraphs.length > 0);
  }

  const chapters: StoryChapterText[] = [];
  let current: StoryChapterText | null = null;
  for (const raw of String(storybook.generatedContent || '').split('\n')) {
    const line = raw.trim();
    if (/^##\s+/.test(line)) {
      current = { number: chapters.length + 1, title: line.replace(/^##\s+/, ''), paragraphs: [] };
      chapters.push(current);
      continue;
    }
    if (!line || /^#\s+/.test(line) || /^-{3,}$/.test(line) || /^\*\*Protagonist:\*\*/i.test(line)) continue;
    if (!current) {
      current = { number: 1, title: 'Reflections', paragraphs: [] };
      chapters.push(current);
    }
    current.paragraphs.push(...toParagraphs(line));
  }
  return chapters.filter((ch) => ch.paragraphs.length > 0);
}

export function toRoman(num: number): string {
  if (!Number.isFinite(num)) return '';
  if (num < 1 || num > 3999) return String(Math.round(num));
  const map: [number, string][] = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, Math.floor(num));
  let out = '';
  for (const [v, s] of map) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

type Styles = Partial<CSSStyleDeclaration>;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  style: Styles = {},
  text?: string,
  children: HTMLElement[] = []
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (text !== undefined) {
    node.textContent = text;
    // Letter-spacing breaks Devanagari conjuncts; keep Hindi labels naturally shaped.
    if (/[\u0900-\u097F]/.test(text)) {
      node.style.letterSpacing = 'normal';
      node.style.textTransform = 'none';
    }
  }
  children.forEach((c) => node.appendChild(c));
  return node;
}

function pageShell(background = PAPER): HTMLDivElement {
  return el('div', {
    width: `${PAGE_W}px`,
    height: `${PAGE_H}px`,
    position: 'relative',
    overflow: 'hidden',
    background,
    color: INK,
    boxSizing: 'border-box',
    fontFamily: SERIF,
  });
}

/** Loads a photo and crops it to exactly w×h (CSS px) as a JPEG data URL, so html2canvas never has to scale it. */
async function croppedPhoto(src: string, w: number, h: number): Promise<string | null> {
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * RENDER_SCALE);
    canvas.height = Math.round(h * RENDER_SCALE);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null; // A missing photo should never break the export; the page falls back to a colour wash.
  }
}

function photoLayer(dataUrl: string | null, w: number, h: number, fallback: string): HTMLElement {
  if (!dataUrl) {
    return el('div', { position: 'absolute', inset: '0', width: `${w}px`, height: `${h}px`, background: fallback });
  }
  const img = el('img', { position: 'absolute', left: '0', top: '0', width: `${w}px`, height: `${h}px`, display: 'block' });
  img.src = dataUrl;
  img.alt = '';
  return img;
}

function shade(css: string): HTMLElement {
  return el('div', { position: 'absolute', inset: '0', background: css });
}

function formatRange(start: Date, end: Date, locale: string): string {
  const opts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' };
  try {
    const a = new Date(start).toLocaleDateString(locale, opts);
    const b = new Date(end).toLocaleDateString(locale, opts);
    return a === b ? a : `${a} – ${b}`;
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Page builders
// ---------------------------------------------------------------------------

function buildCover(sb: StorybookExport, theme: ThemeStyle, photo: string | null, locale: string): HTMLDivElement {
  const page = pageShell('#0F172A');
  page.appendChild(photoLayer(photo, PAGE_W, PAGE_H, theme.accent));
  page.appendChild(shade('linear-gradient(180deg, rgba(15,23,42,0.35) 0%, rgba(15,23,42,0.05) 35%, rgba(15,23,42,0.55) 62%, rgba(15,23,42,0.92) 100%)'));

  const top = el('div', {
    position: 'absolute', top: '56px', left: '64px', right: '64px', display: 'flex',
    justifyContent: 'space-between', alignItems: 'center', color: '#FFFFFF', fontFamily: SANS,
    fontSize: '13px', letterSpacing: '4px', textTransform: 'uppercase', fontWeight: '600',
  }, undefined, [
    el('span', {}, 'MindDiary'),
    el('span', { opacity: '0.85' }, theme.label),
  ]);
  page.appendChild(top);

  const block = el('div', { position: 'absolute', left: '64px', right: '64px', bottom: '96px', color: '#FFFFFF' });
  block.appendChild(el('div', { width: '56px', height: '4px', borderRadius: '2px', background: '#FFFFFF', opacity: '0.85', marginBottom: '28px' }));
  block.appendChild(el('h1', {
    fontFamily: SERIF, fontWeight: '700', fontSize: sb.title.length > 40 ? '46px' : '58px',
    lineHeight: '1.12', margin: '0 0 20px 0', textShadow: '0 2px 18px rgba(0,0,0,0.35)',
  }, sb.title));
  if (sb.protagonist?.name) {
    block.appendChild(el('p', { fontFamily: SERIF, fontStyle: 'italic', fontSize: '22px', margin: '0 0 10px 0', opacity: '0.92' }, L.journey(sb.protagonist.name)));
  }
  const range = formatRange(sb.timeframe.start, sb.timeframe.end, locale);
  if (range) {
    block.appendChild(el('p', { fontFamily: SANS, fontSize: '15px', margin: '0', opacity: '0.8', letterSpacing: '0.5px' }, range));
  }
  page.appendChild(block);
  return page;
}

function buildOpening(theme: ThemeStyle, photo: string | null, chapters: StoryChapterText[]): HTMLDivElement {
  const page = pageShell();
  const bandH = 430;
  const band = el('div', { position: 'absolute', left: '0', top: '0', width: `${PAGE_W}px`, height: `${bandH}px`, overflow: 'hidden' });
  band.appendChild(photoLayer(photo, PAGE_W, bandH, theme.tint));
  band.appendChild(shade(`linear-gradient(180deg, rgba(251,248,243,0) 55%, ${PAPER} 100%)`));
  page.appendChild(band);

  const words = chapters.reduce((n, ch) => n + ch.paragraphs.join(' ').split(/\s+/).filter(Boolean).length, 0);
  const body = el('div', { position: 'absolute', left: '96px', right: '96px', top: `${bandH + 30}px`, textAlign: 'center' });
  body.appendChild(el('div', { fontFamily: SANS, fontSize: '12px', letterSpacing: '4px', textTransform: 'uppercase', color: theme.accent, fontWeight: '600', marginBottom: '22px' }, L.forYou));
  body.appendChild(el('p', { fontFamily: SERIF, fontStyle: 'italic', fontSize: '24px', lineHeight: '1.6', margin: '0 0 28px 0', color: INK },
    L.dedication));
  body.appendChild(el('div', { width: '48px', height: '2px', background: theme.accent, opacity: '0.6', margin: '0 auto 32px auto' }));

  const stats = el('div', { display: 'flex', justifyContent: 'center', gap: '44px', fontFamily: SANS, color: MUTED });
  const stat = (value: string, label: string) => el('div', {}, undefined, [
    el('div', { fontFamily: SERIF, fontSize: '30px', fontWeight: '700', color: INK }, value),
    el('div', { fontSize: '11px', letterSpacing: '2px', textTransform: 'uppercase', marginTop: '4px' }, label),
  ]);
  stats.appendChild(stat(String(chapters.length), chapters.length === 1 ? L.chapter : L.chapters));
  stats.appendChild(stat(words.toLocaleString('en-US'), L.words));
  stats.appendChild(stat(String(Math.max(1, Math.ceil(words / 230))), L.minRead));
  body.appendChild(stats);
  page.appendChild(body);

  page.appendChild(el('div', { position: 'absolute', bottom: '56px', left: '0', right: '0', textAlign: 'center', fontFamily: SANS, fontSize: '11px', color: MUTED, letterSpacing: '1px' },
    L.privateNote));
  return page;
}

const TOC_ROWS_PER_PAGE = 14;
const MAX_BODY_PAGES = 400;

function buildContents(theme: ThemeStyle, entries: { chapter: StoryChapterText; page: number }[], continued = false): HTMLDivElement {
  const page = pageShell();
  page.appendChild(el('div', { position: 'absolute', left: '0', top: '0', bottom: '0', width: '14px', background: theme.accent, opacity: '0.85' }));
  const wrap = el('div', { position: 'absolute', left: '110px', right: '96px', top: '140px' });
  wrap.appendChild(el('div', { fontFamily: SANS, fontSize: '12px', letterSpacing: '4px', textTransform: 'uppercase', color: theme.accent, fontWeight: '600', marginBottom: '14px' }, L.inside));
  wrap.appendChild(el('h2', { fontFamily: SERIF, fontSize: '44px', fontWeight: '700', margin: '0 0 56px 0' }, continued ? `${L.contents} (…)` : L.contents));

  for (const { chapter, page: num } of entries) {
    const row = el('div', { display: 'flex', alignItems: 'baseline', gap: '18px', padding: '16px 0', borderBottom: '1px solid rgba(31,36,48,0.1)' });
    row.appendChild(el('span', { fontFamily: SERIF, fontSize: '18px', color: theme.accent, width: '52px', flexShrink: '0' }, toRoman(chapter.number)));
    row.appendChild(el('span', { fontFamily: SERIF, fontSize: '20px', flex: '1', lineHeight: '1.35' }, chapter.title));
    row.appendChild(el('span', { fontFamily: SANS, fontSize: '14px', color: MUTED, flexShrink: '0' }, String(num)));
    wrap.appendChild(row);
  }
  page.appendChild(wrap);
  return page;
}

const BODY_TOP = 112;
const BODY_SIDE = 96;
const BODY_BOTTOM = 104;
const OPENER_PHOTO_H = 400;

function paragraphEl(text: string, first: boolean, accent: string, continuation = false): HTMLParagraphElement {
  const p = el('p', {
    fontFamily: SERIF, fontSize: '17px', lineHeight: '1.8', margin: '0 0 16px 0',
    textAlign: 'justify', textIndent: first || continuation ? '0' : '28px', color: INK,
    hyphens: 'auto', overflowWrap: 'anywhere',
  });
  const firstChar = Array.from(text)[0] || '';
  if (first && text.length > firstChar.length && /^[\p{L}\p{N}]/u.test(firstChar) && !/[ऀ-ॿ]/.test(firstChar)) {
    const cap = el('span', { float: 'left', fontFamily: SERIF, fontSize: '64px', lineHeight: '0.9', fontWeight: '700', color: accent, padding: '6px 10px 0 0' }, firstChar);
    p.appendChild(cap);
    p.appendChild(document.createTextNode(text.slice(firstChar.length)));
  } else {
    p.textContent = text;
  }
  return p;
}

interface BodyPage {
  page: HTMLDivElement;
  body: HTMLDivElement;
  chapter: StoryChapterText;
  isOpener: boolean;
}

function newBodyPage(theme: ThemeStyle, chapter: StoryChapterText, opener: boolean, photo: string | null): BodyPage {
  const page = pageShell();
  let top = BODY_TOP;
  if (opener) {
    const band = el('div', { position: 'absolute', left: '0', top: '0', width: `${PAGE_W}px`, height: `${OPENER_PHOTO_H}px`, overflow: 'hidden' });
    band.appendChild(photoLayer(photo, PAGE_W, OPENER_PHOTO_H, theme.tint));
    band.appendChild(shade('linear-gradient(180deg, rgba(15,23,42,0.15) 0%, rgba(15,23,42,0.25) 45%, rgba(15,23,42,0.8) 100%)'));
    const label = el('div', { position: 'absolute', left: `${BODY_SIDE}px`, right: `${BODY_SIDE}px`, bottom: '40px', color: '#FFFFFF' });
    label.appendChild(el('div', { fontFamily: SANS, fontSize: '13px', letterSpacing: '4px', textTransform: 'uppercase', fontWeight: '600', opacity: '0.9', marginBottom: '10px' }, `${L.chapter} ${toRoman(chapter.number)}`));
    label.appendChild(el('h2', { fontFamily: SERIF, fontSize: chapter.title.length > 42 ? '32px' : '40px', fontWeight: '700', lineHeight: '1.2', margin: '0' }, chapter.title));
    band.appendChild(label);
    page.appendChild(band);
    top = OPENER_PHOTO_H + 48;
  }
  const body = el('div', {
    position: 'absolute', left: `${BODY_SIDE}px`, right: `${BODY_SIDE}px`, top: `${top}px`,
    height: `${PAGE_H - top - BODY_BOTTOM}px`, overflow: 'hidden',
  });
  page.appendChild(body);
  return { page, body, chapter, isOpener: opener };
}

function decorateBodyPage(bp: BodyPage, bookTitle: string, pageNumber: number, theme: ThemeStyle): void {
  if (!bp.isOpener) {
    const header = el('div', {
      position: 'absolute', top: '52px', left: `${BODY_SIDE}px`, right: `${BODY_SIDE}px`, display: 'flex',
      justifyContent: 'space-between', fontFamily: SANS, fontSize: '11px', letterSpacing: '2px',
      textTransform: 'uppercase', color: MUTED, borderBottom: '1px solid rgba(31,36,48,0.1)', paddingBottom: '12px',
    }, undefined, [
      el('span', { maxWidth: '60%', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }, bookTitle),
      el('span', { color: theme.accent }, `${L.chapter} ${toRoman(bp.chapter.number)}`),
    ]);
    bp.page.appendChild(header);
  }
  bp.page.appendChild(el('div', {
    position: 'absolute', bottom: '48px', left: '0', right: '0', textAlign: 'center',
    fontFamily: SERIF, fontSize: '13px', color: MUTED,
  }, `—  ${pageNumber}  —`));
}

function buildClosing(theme: ThemeStyle, photo: string | null): HTMLDivElement {
  const page = pageShell('#0F172A');
  page.appendChild(photoLayer(photo, PAGE_W, PAGE_H, theme.accent));
  page.appendChild(shade('linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.7) 100%)'));
  const block = el('div', { position: 'absolute', left: '96px', right: '96px', top: '50%', transform: 'translateY(-50%)', textAlign: 'center', color: '#FFFFFF' });
  block.appendChild(el('div', { fontFamily: SERIF, fontStyle: 'italic', fontSize: '54px', marginBottom: '22px' }, L.theEnd));
  block.appendChild(el('p', { fontFamily: SERIF, fontSize: '20px', lineHeight: '1.6', margin: '0 0 36px 0', opacity: '0.92' },
    L.continues));
  block.appendChild(el('div', { width: '48px', height: '2px', background: '#FFFFFF', opacity: '0.6', margin: '0 auto 22px auto' }));
  block.appendChild(el('div', { fontFamily: SANS, fontSize: '12px', letterSpacing: '4px', textTransform: 'uppercase', opacity: '0.85' }, 'MindDiary'));
  page.appendChild(block);
  return page;
}

const VIGNETTE_H = 230;

/** Fills spare space at the end of a chapter with a soft photo vignette and an ornament. */
function addChapterVignette(body: HTMLElement, photo: string | null, theme: ThemeStyle): void {
  if (!photo) return;
  const last = body.lastElementChild as HTMLElement | null;
  const used = last ? last.offsetTop + last.offsetHeight : 0;
  const free = body.clientHeight - used;
  if (free < VIGNETTE_H + 70) return;
  const w = PAGE_W - BODY_SIDE * 2;
  const wrap = el('div', { marginTop: '28px', textAlign: 'center' });
  const frame = el('div', { position: 'relative', width: `${w}px`, height: `${VIGNETTE_H}px`, borderRadius: '18px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(15,23,42,0.18)' });
  frame.appendChild(photoLayer(photo, w, VIGNETTE_H, theme.tint));
  wrap.appendChild(frame);
  wrap.appendChild(el('div', { fontFamily: SERIF, fontSize: '22px', color: theme.accent, marginTop: '18px', letterSpacing: '10px' }, '· · ·'));
  body.appendChild(wrap);
  if (overflows(body)) body.removeChild(wrap);
}

/** True when the body box overflows its fixed height. */
function overflows(body: HTMLElement): boolean {
  return body.scrollHeight > body.clientHeight + 1;
}

/**
 * Appends a paragraph, splitting it across pages by words when needed.
 * Returns the text that did not fit (empty string when it all fit).
 */
function fitParagraph(body: HTMLElement, text: string, first: boolean, accent: string, continuation = false): string {
  const p = paragraphEl(text, first, accent, continuation);
  body.appendChild(p);
  if (!overflows(body)) return '';
  body.removeChild(p);

  const words = text.split(' ');
  let lo = 0;
  let hi = words.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const trial = paragraphEl(words.slice(0, mid).join(' '), first, accent, continuation);
    body.appendChild(trial);
    const fits = !overflows(body);
    body.removeChild(trial);
    if (fits) lo = mid;
    else hi = mid - 1;
  }
  if (lo === 0) return text;
  body.appendChild(paragraphEl(words.slice(0, lo).join(' '), first, accent, continuation));
  return words.slice(lo).join(' ');
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

let exportQueue: Promise<unknown> = Promise.resolve();

/** Renders and downloads the storybook PDF. Exports run one at a time (they share page strings). */
export function renderStorybookPdf(storybook: StorybookExport, locale = 'en-US'): Promise<void> {
  const run = exportQueue.then(() => renderStorybookPdfNow(storybook, locale));
  exportQueue = run.catch(() => undefined);
  return run;
}

async function renderStorybookPdfNow(storybook: StorybookExport, locale: string): Promise<void> {
  const [{ default: JsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
    import('@fontsource/lora/700.css'),
    import('@fontsource/lora/400-italic.css'),
  ]);
  if (document.fonts?.load) {
    // fonts.ready doesn't start downloads: load the faces before any layout measurement
    await Promise.all([
      document.fonts.load('400 16px Lora'),
      document.fonts.load('italic 400 16px Lora'),
      document.fonts.load('700 16px Lora'),
      document.fonts.load('400 16px "Noto Sans Devanagari"', '\u0905'),
    ]).catch(() => undefined);
  }
  if (document.fonts?.ready) await document.fonts.ready;

  L = storybook.language === 'hi' || /^hi/.test(locale) ? STRINGS.hi : STRINGS.en;
  const baseTheme = THEMES[storybook.theme] || THEMES.dramatic;
  const theme = { ...baseTheme, label: L.themes[storybook.theme] || baseTheme.label };
  const chapters = extractStoryChapters(storybook);
  if (chapters.length === 0) {
    chapters.push({ number: 1, title: 'Reflections', paragraphs: toParagraphs(storybook.generatedContent || '') });
  }

  const host = el('div', { position: 'fixed', left: '-10000px', top: '0', width: `${PAGE_W}px`, zIndex: '-1', pointerEvents: 'none' });
  host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);

  try {
    const chapterPhotoKeys = CHAPTER_PHOTO_ORDER.filter((k) => k !== theme.cover);
    const [coverPhoto, openingPhoto, closingPhoto, ...chapterPhotos] = await Promise.all([
      croppedPhoto(PHOTOS[theme.cover], PAGE_W, PAGE_H),
      croppedPhoto(PHOTOS[chapterPhotoKeys[0]], PAGE_W, 430),
      croppedPhoto(PHOTOS[chapterPhotoKeys[chapterPhotoKeys.length - 1]], PAGE_W, PAGE_H),
      ...chapterPhotoKeys.map((k) => croppedPhoto(PHOTOS[k], PAGE_W, OPENER_PHOTO_H)),
    ]);
    const vignettePhotos = await Promise.all(
      chapterPhotoKeys.map((k) => croppedPhoto(PHOTOS[k], PAGE_W - BODY_SIDE * 2, VIGNETTE_H))
    );

    // 1. Lay out the chapter pages first so the contents page can show real page numbers.
    const tocPages = Math.max(1, Math.ceil(chapters.length / TOC_ROWS_PER_PAGE));
    const FRONT_MATTER = 2 + tocPages; // cover, opening, contents page(s)
    const bodyPages: BodyPage[] = [];
    const toc: { chapter: StoryChapterText; page: number }[] = [];
    chapters.forEach((chapter, ci) => {
      let bp = newBodyPage(theme, chapter, true, chapterPhotos[(ci + 1) % chapterPhotos.length] ?? null);
      host.appendChild(bp.page);
      bodyPages.push(bp);
      toc.push({ chapter, page: FRONT_MATTER + bodyPages.length });
      chapter.paragraphs.forEach((para, pi) => {
        let rest = fitParagraph(bp.body, para, pi === 0, theme.accent);
        while (rest) {
          if (bodyPages.length >= MAX_BODY_PAGES) {
            // Never save a PDF with silently missing text
            throw new Error('This story is too long to export as a PDF. Try shortening a chapter.');
          }
          bp = newBodyPage(theme, chapter, false, null);
          host.appendChild(bp.page);
          bodyPages.push(bp);
          const before = rest;
          rest = fitParagraph(bp.body, rest, false, theme.accent, true);
          if (rest === before) {
            // A single unbreakable word longer than a page: place it anyway rather than loop.
            bp.body.appendChild(paragraphEl(rest, false, theme.accent));
            rest = '';
          }
        }
      });
      addChapterVignette(bp.body, vignettePhotos[(ci + 3) % vignettePhotos.length] ?? null, theme);
    });
    bodyPages.forEach((bp, i) => decorateBodyPage(bp, storybook.title, FRONT_MATTER + i + 1, theme));

    const pages: HTMLDivElement[] = [
      buildCover(storybook, theme, coverPhoto, locale),
      buildOpening(theme, openingPhoto, chapters),
      ...Array.from({ length: tocPages }, (_, i) =>
        buildContents(theme, toc.slice(i * TOC_ROWS_PER_PAGE, (i + 1) * TOC_ROWS_PER_PAGE), i > 0)
      ),
      ...bodyPages.map((bp) => bp.page),
      buildClosing(theme, closingPhoto),
    ];

    // 2. Rasterise each page onto A4.
    const pdf = new JsPDF({ unit: 'pt', format: 'a4', compress: true });
    pdf.setProperties({ title: storybook.title, subject: theme.label, creator: 'MindDiary' });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      if (!page.isConnected) host.appendChild(page);
      const canvas = await html2canvas(page, {
        scale: RENDER_SCALE,
        backgroundColor: null,
        useCORS: true,
        logging: false,
        width: PAGE_W,
        height: PAGE_H,
        windowWidth: PAGE_W,
      });
      if (i > 0) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', JPEG_QUALITY), 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
      host.removeChild(page);
    }

    const safeTitle = storybook.title
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, '')
      .trim()
      .replace(/\s+/g, '_') || 'Storybook';
    pdf.save(`${safeTitle}_Storybook.pdf`);
  } finally {
    host.remove();
  }
}
