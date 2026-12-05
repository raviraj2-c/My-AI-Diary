import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';
import { DiaryList } from '../components/Diary/DiaryList';
import type { DiaryEntry } from '../types';

describe('DiaryList collapsed preview', () => {
  it('shows decoded text instead of raw HTML entities', () => {
    const entry = {
      id: 'e1',
      title: 'Entity check',
      content: '<p>Tom &amp; Jerry &lt;3</p><p>Next paragraph</p>',
      mood: 'happy',
      entryDate: '2026-12-01T00:00:00.000Z',
      tags: [],
      media: [],
      images: [],
    } as unknown as DiaryEntry;

    render(
      <I18nextProvider i18n={i18n}>
        <DiaryList entries={[entry]} onEdit={() => {}} onDelete={() => {}} />
      </I18nextProvider>
    );

    expect(screen.getByText('Tom & Jerry <3 Next paragraph')).toBeInTheDocument();
    expect(screen.queryByText(/&amp;|&lt;/)).not.toBeInTheDocument();
  });
});
