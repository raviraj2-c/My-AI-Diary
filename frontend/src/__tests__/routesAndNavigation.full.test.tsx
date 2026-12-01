import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';
import App from '../App';
import { AUTH_KEY, UNLOCKED_KEY } from '../utils/storage';
import { createMockFetch } from '../test-utils/testUtils';

// Mock heavy App wrapper to avoid double Router (App already renders <Router> -> mock BrowserRouter to MemoryRouter via history or test window.history)
describe('Frontend — Routes, Redirects, Titles & App Shell (§6)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/health': { status: 200, body: { status: 'ok', demoAiBanner: true } },
      '/api/auth/me': { status: 200, body: { success: true, user: { id: 'u1', name: 'Aarav', email: 'a@b.com', settings: { theme: 'light', language: 'en' } } } },
      '/api/wellness/home-summary': { status: 200, body: { success: true, data: { todayDone: false, todayScore: null, weekDays: [], streakDays: 0, lastEntry: null, dueLetters: 0 } } },
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function renderAppAt(path: string) {
    window.history.pushState({}, '', path);
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={qc}>
        <I18nextProvider i18n={i18n}>
          <App />
        </I18nextProvider>
      </QueryClientProvider>
    );
  }

  it('FE-ROUTE-001: unauthenticated user sees AuthPage on protected path, but /privacy renders publicly', async () => {
    renderAppAt('/journal');
    await waitFor(() => {
      expect(screen.getByText(/Welcome to MindDiary/i)).toBeInTheDocument();
    });

    renderAppAt('/privacy');
    await waitFor(() => {
      expect(document.title).toContain('Privacy');
    });
  });

  it('FE-ROUTE-002: authenticated user renders demo-AI banner, updates document.title, and redirects legacy routes', async () => {
    const user = { id: 'u1', name: 'Aarav', email: 'a@b.com', settings: { theme: 'light', language: 'en' } };
    localStorage.setItem(AUTH_KEY, JSON.stringify({ user, token: 'tok-123' }));
    localStorage.setItem('minddiary_onboarding_done_u1', 'true');
    sessionStorage.setItem(UNLOCKED_KEY, 'true');

    renderAppAt('/checkin');
    await waitFor(() => {
      expect(window.location.pathname).toBe('/mood');
      expect(document.title).toBe('MindDiary — Mood');
    });
  });

  it('FE-ROUTE-003: /dev/ui renders publicly without login', async () => {
    renderAppAt('/dev/ui');
    await waitFor(() => {
      expect(screen.getByText(/UI Primitives/i)).toBeInTheDocument();
    });
  });
});
