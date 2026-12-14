import { describe, it, expect } from 'vitest';
import { toParagraphs, extractStoryChapters, toRoman } from '../services/storybookPdf';

describe('storybook PDF text preparation', () => {
  it('turns sanitised HTML into plain paragraphs with entities decoded', () => {
    expect(toParagraphs('<p>Hello &amp; <strong>welcome</strong></p><p>&lt;tag&gt; second</p>')).toEqual([
      'Hello & welcome',
      '<tag> second',
    ]);
  });

  it('strips light markdown and separators', () => {
    expect(toParagraphs('**Bold** start\n\n---\n\n## Heading\nplain')).toEqual(['Bold start', 'Heading', 'plain']);
  });

  it('uses structured chapters when present and drops empty ones', () => {
    const chapters = extractStoryChapters({
      generatedContent: '',
      chapters: [
        { chapterNumber: 1, title: 'One', content: '<p>a</p><p>b</p>' },
        { chapterNumber: 2, title: 'Empty', content: '   ' },
      ],
    });
    expect(chapters).toEqual([{ number: 1, title: 'One', paragraphs: ['a', 'b'] }]);
  });

  it('parses markdown generatedContent into chapters', () => {
    const chapters = extractStoryChapters({
      generatedContent: '# Book\n\n**Protagonist:** Ravi\n\n---\n\n## Dawn\nFirst line.\n\n## Dusk\nLast line.',
    });
    expect(chapters.map((c) => c.title)).toEqual(['Dawn', 'Dusk']);
    expect(chapters[1].paragraphs).toEqual(['Last line.']);
  });

  it('formats roman numerals', () => {
    expect([1, 4, 9, 14, 40].map(toRoman)).toEqual(['I', 'IV', 'IX', 'XIV', 'XL']);
  });
});

describe('storybook PDF edge cases', () => {
  it('keeps tag-shaped prose as text', () => {
    expect(toParagraphs('I wrote <ideas> in my notebook.')).toEqual(['I wrote <ideas> in my notebook.']);
  });

  it('never loops on huge or invalid chapter numbers', () => {
    expect(toRoman(1e20)).toBe('100000000000000000000');
    expect(toRoman(Number.NaN)).toBe('');
    expect(
      extractStoryChapters({ generatedContent: '', chapters: [{ chapterNumber: 1e20, title: 'Big', content: 'x' }] })[0].number
    ).toBe(1);
  });
});
