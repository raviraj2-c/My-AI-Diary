import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Dashboard } from '../pages/Dashboard';
import { DiaryPage } from '../pages/DiaryPage';
import { CalendarPage } from '../pages/CalendarPage';
import { Sidebar } from '../components/common/Sidebar';
import { MobileBottomBar } from '../components/common/MobileBottomBar';
import { ToastProvider } from '../components/common/Toast';

const mockFetchEntryById = vi.fn().mockResolvedValue({
  id: 'e1',
  userId: 'u1',
  title: 'Last entry title',
  content: '<p>Hello world</p>',
  tags: [],
  mood: 'peaceful',
  entryDate: new Date('2026-11-25T10:00:00Z'),
  date: new Date('2026-11-25T10:00:00Z'),
  createdAt: new Date('2026-11-25T10:00:00Z'),
  updatedAt: new Date('2026-11-25T10:00:00Z'),
});

let mockEntriesList: Array<Record<string, unknown>> = [];
let mockLastEntry: Record<string, unknown> | null = null;

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Asha', email: 'asha@example.com', settings: { country: 'India' } },
    isAuthenticated: true,
    loading: false,
  }),
}));

vi.mock('../hooks/useSettings', () => ({
  useSettings: () => ({
    settings: { isStudent: false, theme: 'light', country: 'India', allowAIFeatures: false },
  }),
}));

vi.mock('../hooks/useDiary', () => ({
  useDiary: () => ({
    entries: mockEntriesList,
    saveEntry: vi.fn(),
    updateEntry: vi.fn(),
    deleteEntry: vi.fn(),
    hasMore: false,
    loadMore: vi.fn(),
    loading: false,
  }),
}));

vi.mock('../services/diaryService', () => ({
  DiaryService: {
    fetchEntryById: (...args: unknown[]) => mockFetchEntryById(...args),
  },
}));

vi.mock('../hooks/useQueries', () => ({
  useHomeSummary: () => ({
    data: {
      streakDays: 3,
      todayMood: null,
      weekDays: [],
      lastEntry: mockLastEntry,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useInvalidateWellness: () => vi.fn(),
  useCalendarMonth: () => ({ data: [], isLoading: false }),
  useEntries: () => ({ data: { entries: [] }, isLoading: false }),
}));

const renderWithWriteRoutes = (initialPath: string, ui: React.ReactElement) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <Routes>
          <Route path="/" element={ui} />
          <Route path="/journal" element={ui} />
          <Route path="/write" element={<DiaryPage mode="compose" />} />
          <Route path="/write/:id" element={<DiaryPage mode="compose" />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );

describe('Phase 1: All write entry points open the editor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEntriesList = [];
    mockLastEntry = null;
  });

  it('opens editor from plain /write, /write?date=..., and /write/:id', async () => {
    const { unmount } = renderWithWriteRoutes('/write', <div />);
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
    unmount();

    const { unmount: unmountDate } = renderWithWriteRoutes('/write?date=2026-11-20', <div />);
    await waitFor(() => {
      expect(screen.getByText(/20 Nov|Nov 20/i)).toBeInTheDocument();
    });
    unmountDate();

    renderWithWriteRoutes('/write/e1', <div />);
    await waitFor(() => {
      expect(mockFetchEntryById).toHaveBeenCalledWith('e1');
      expect(screen.getByDisplayValue('Last entry title')).toBeInTheDocument();
    });
  });

  it('opens editor from Dashboard empty state and last-entry card', async () => {
    const { unmount } = renderWithWriteRoutes('/', <Dashboard />);
    fireEvent.click(screen.getByRole('button', { name: /Write your first entry/i }));
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
    unmount();

    mockLastEntry = { id: 'e1', title: 'Last entry title', date: '2026-11-25T10:00:00Z', mood: 'peaceful' };
    renderWithWriteRoutes('/', <Dashboard />);
    fireEvent.click(screen.getByText('Last entry title'));
    await waitFor(() => {
      expect(screen.getByDisplayValue('Last entry title')).toBeInTheDocument();
    });
  });

  it('opens editor from Journal empty state and Journal header button', () => {
    const { unmount } = renderWithWriteRoutes('/journal', <DiaryPage mode="list" />);
    fireEvent.click(screen.getByRole('button', { name: /Write entry/i }));
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
    unmount();

    renderWithWriteRoutes('/journal', <DiaryPage mode="list" />);
    fireEvent.click(screen.getByRole('button', { name: /Write Diary Entry/i }));
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
  });

  it('Sidebar + and MobileBottomBar + link to /write, and Calendar day opens editor', () => {
    render(
      <MemoryRouter initialEntries={['/journal?tab=calendar']}>
        <ToastProvider>
          <Sidebar />
          <MobileBottomBar />
          <Routes>
            <Route path="/journal" element={<CalendarPage />} />
            <Route path="/write" element={<DiaryPage mode="compose" />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    const writeLinks = screen.getAllByLabelText('Write');
    expect(writeLinks).toHaveLength(2);
    writeLinks.forEach((link) => expect(link).toHaveAttribute('href', '/write'));

    fireEvent.click(screen.getAllByRole('button', { name: /Write/i })[0]);
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
  });
});
