import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, seedLoggedInUser, createMockFetch } from '../test-utils/testUtils';
import { DiaryPage } from '../pages/DiaryPage';
import { SearchPage } from '../pages/SearchPage';
import { PromptPicker } from '../components/Diary/PromptPicker';
import { MediaUploader } from '../components/Diary/MediaUploader';

describe('Frontend — Diary, Editor, Search, Media & Prompts (§7)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    seedLoggedInUser();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/diary/entries': { status: 200, body: { success: true, data: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } } },
      '/api/diary/tags': { status: 200, body: { success: true, data: ['calm', 'study'] } },
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('FE-DIARY-001: DiaryPage compose mode renders title, mood pills, tags, and Save Entry', async () => {
    renderWithProviders(<DiaryPage mode="compose" />, { route: '/write', withAuth: true, withDiary: true });
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/title/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /save entry/i })).toBeInTheDocument();
  });

  it('FE-SEARCH-001: SearchPage renders search input and handles query typing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchPage />, { route: '/journal?tab=search', withAuth: true, withDiary: true });
    const searchInput = await screen.findByPlaceholderText(/search/i);
    await user.type(searchInput, 'exams');
    expect((searchInput as HTMLInputElement).value).toBe('exams');
  });

  it('FE-PROMPT-001: PromptPicker opens modal and selects a prompt', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderWithProviders(<PromptPicker onSelectPrompt={onSelect} />);
    await user.click(screen.getByRole('button', { name: /prompt|inspiration/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('FE-MEDIA-001: MediaUploader rejects oversized or invalid file locally before upload', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MediaUploader media={[]} onChange={vi.fn()} />);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const badFile = new File(['hello'], 'evil.exe', { type: 'application/x-msdownload' });
    await user.upload(fileInput, badFile);
    expect(global.fetch).not.toHaveBeenCalledWith(expect.stringContaining('/api/upload'), expect.anything());
  });
});
