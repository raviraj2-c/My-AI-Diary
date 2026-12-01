import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, seedLoggedInUser, createMockFetch } from '../test-utils/testUtils';
import { TalkPage } from '../pages/TalkPage';
import { StoriesPage } from '../pages/StoriesPage';
import { StudentPage } from '../pages/StudentPage';
import { ExportPage } from '../pages/ExportPage';
import { StoryCover } from '../components/Export/StoryCover';

describe('Frontend — Talk, Stories, Export & Student (§7)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    seedLoggedInUser();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/chat/messages': { status: 200, body: { success: true, data: [] } },
      '/api/ai/usage': { status: 200, body: { success: true, data: { count: 0, limit: 30, remaining: 30, allowAIFeatures: true, allowDiaryAI: true } } },
      '/api/ai/ask-diary/history': { status: 200, body: { success: true, data: [] } },
      '/api/ai/storybooks': { status: 200, body: { success: true, data: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } } },
      '/api/student/exams': { status: 200, body: { success: true, data: [] } },
      '/api/student/study-stats': { status: 200, body: { success: true, data: { minutesToday: 0, minutesWeek: 0, totalSessionsWeek: 0 } } },
      '/api/student/burnout-status': { status: 200, body: { success: true, data: { burnoutRisk: false, message: 'Doing okay' } } },
      '/api/student/small-wins': { status: 200, body: { success: true, data: { tasks: [{ text: 'Step 1', completed: false }] } } },
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('FE-TALK-001: TalkPage switches between Chat and My diary modes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TalkPage />, { route: '/talk', withAuth: true });
    const myDiaryBtn = await screen.findByText(/my diary/i);
    await user.click(myDiaryBtn);
    await waitFor(() => {
      expect(screen.getAllByText(/ask.*diary|diary/i).length).toBeGreaterThan(0);
    });
  });

  it('FE-STORY-001: StoriesPage renders empty library and StoryCover renders without inline SVG', async () => {
    renderWithProviders(<StoriesPage />, { withAuth: true, withDiary: true });
    await waitFor(() => {
      expect(screen.getByText(/Storybook Library/i)).toBeInTheDocument();
    });

    const { container } = renderWithProviders(
      <StoryCover
        theme="dramatic"
        title="Quiet Nights"
        protagonist="Aarav"
        timeframe={{ start: new Date('2026-06-01'), end: new Date('2026-06-30') }}
      />
    );
    expect(screen.getByText('Quiet Nights')).toBeInTheDocument();
    // Decorative corner ornament uses CSS border, not <svg>
    expect(container.querySelectorAll('svg.opacity-40').length).toBe(0);
  });

  it('FE-STUDENT-001: StudentPage renders Pomodoro timer, Small Wins, and Exam tracker', async () => {
    renderWithProviders(<StudentPage />, { withAuth: true });
    await waitFor(() => {
      expect(screen.getByText(/25:00/)).toBeInTheDocument();
      expect(screen.getByText(/Small Wins/i)).toBeInTheDocument();
    });
  });

  it('FE-EXPORT-001: ExportPage renders JSON/PDF export actions', async () => {
    renderWithProviders(<ExportPage />, { withAuth: true, withDiary: true });
    await waitFor(() => {
      expect(screen.getAllByText(/export/i).length).toBeGreaterThan(0);
    });
  });
});
