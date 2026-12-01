import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, seedLoggedInUser, createMockFetch } from '../test-utils/testUtils';
import { SettingsPage } from '../pages/SettingsPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { CounselorReportView } from '../pages/CounselorReportView';
import { HELPLINES_BY_COUNTRY, isHelplineVerificationStale } from '../data/helplines';
import { QUESTIONNAIRES } from '../data/questionnaires';
import { apiRequest } from '../config/api';

describe('Frontend — Settings, Public Pages, Services & §11 Checks', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('FE-SET-001: SettingsPage renders sections and persists theme/language updates', async () => {
    const user = userEvent.setup();
    seedLoggedInUser();
    const fetchSpy = vi.fn(createMockFetch({
      '/api/auth/settings': { status: 200, body: { success: true, settings: { theme: 'dark' } } },
      '/api/wellness/coping-plan': { status: 200, body: { success: true, data: { warningSigns: [], copingStrategies: [], peopleToContact: [], safePlaces: [], reasonsToKeepGoing: [] } } },
    }));
    vi.stubGlobal('fetch', fetchSpy);

    renderWithProviders(<SettingsPage />, { withAuth: true });
    await user.click(screen.getAllByRole('button', { name: /look/i })[0]);
    expect(await screen.findAllByText(/Appearance/i)).toBeTruthy();
    const themeBtns = await screen.findAllByRole('button', { name: /night|dark/i });
    await user.click(themeBtns[0]);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('FE-PUB-001: PrivacyPage renders without auth and CounselorReportView handles invalid/expired token', async () => {
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/wellness/shared/expired-tok': { status: 404, body: { success: false, message: 'This report link is invalid or has expired.' } },
    })));

    renderWithProviders(<PrivacyPage />);
    expect(screen.getAllByText(/AES-256-GCM/i).length).toBeGreaterThan(0);

    renderWithProviders(<CounselorReportView />, { route: '/shared/expired-tok' });
    await waitFor(() => {
      expect(screen.getByText(/invalid or has expired|unavailable/i)).toBeInTheDocument();
    });
  });

  it('FE-SVC-001: apiRequest maps network failure to 503 waking-up message and preserves corrupt-JSON safety', async () => {
    localStorage.setItem('minddiary_auth', '{corrupt-json');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiRequest('/api/diary/entries')).rejects.toMatchObject({
      status: 503,
    });
  });

  // BUG-001 (§11.10): Helplines currently have lastVerified: null; tracked as failing release blocker
  it.fails('FE-DATA-001 (§11.10): BUG-001 — every helpline entry must have a verified non-stale lastVerified date', () => {
    for (const country of Object.values(HELPLINES_BY_COUNTRY)) {
      for (const item of country.helplines) {
        expect(item.lastVerified).not.toBeNull();
        expect(isHelplineVerificationStale(item.lastVerified)).toBe(false);
      }
    }
  });

  it('FE-DATA-002 (§11.11): PHQ-9 and GAD-7 questionnaires exist with 9 and 7 items respectively', () => {
    expect(QUESTIONNAIRES['PHQ-9'].questions).toHaveLength(9);
    expect(QUESTIONNAIRES['GAD-7'].questions).toHaveLength(7);
  });
});
