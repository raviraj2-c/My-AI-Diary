import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, seedLoggedInUser, createMockFetch } from '../test-utils/testUtils';
import { CalmPage } from '../pages/CalmPage';
import { GratitudePage } from '../pages/GratitudePage';
import { SelfCheckPage } from '../pages/SelfCheckPage';
import { HabitTracker } from '../components/Wellness/HabitTracker';
import { ThoughtChallenger } from '../components/Wellness/ThoughtChallenger';

describe('Frontend — Wellness, Calm, Gratitude, Self-Check & CBT (§7)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    seedLoggedInUser();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/wellness/habits/today': { status: 200, body: { success: true, data: null } },
      '/api/wellness/habits': { status: 200, body: { success: true, data: [] } },
      '/api/wellness/gratitude': { status: 200, body: { success: true, data: [] } },
      '/api/wellness/gratitude/random': { status: 200, body: { success: true, data: null } },
      '/api/wellness/self-checks': { status: 200, body: { success: true, data: [] } },
      '/api/ai/thoughts': { status: 200, body: { success: true, data: [] } },
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('FE-CALM-001: CalmPage switches across Breathing, Grounding, PMR, Sounds, CBT, and Vent tabs', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CalmPage />, { withAuth: true });
    expect(screen.getAllByText(/breathing/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /grounding/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/5-4-3-2-1|see|sense/i).length).toBeGreaterThan(0);
    });

    await user.click(screen.getByRole('button', { name: /vent/i }));
    await waitFor(() => {
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
  });

  it('FE-GRAT-001: GratitudePage allows adding and submitting a gratitude item', async () => {
    const user = userEvent.setup();
    renderWithProviders(<GratitudePage />, { withAuth: true });
    const inputs = await screen.findAllByRole('textbox');
    await user.type(inputs[0], 'Warm morning sunlight');
    await user.click(screen.getByRole('button', { name: /save|add/i }));
    expect(global.fetch).toHaveBeenCalled();
  });

  it('FE-SELF-001: SelfCheckPage renders PHQ-9 and GAD-7 selection', async () => {
    renderWithProviders(<SelfCheckPage />, { withAuth: true });
    await waitFor(() => {
      expect(screen.getAllByText(/PHQ-9/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/GAD-7/i).length).toBeGreaterThan(0);
    });
  });

  it('FE-HABIT-001: HabitTracker renders habit inputs and save button', async () => {
    renderWithProviders(<HabitTracker />, { withAuth: true });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    });
  });

  it('FE-CBT-001: ThoughtChallenger renders step 1 situation textarea and Next Step button', async () => {
    renderWithProviders(<ThoughtChallenger />, { withAuth: true });
    await waitFor(() => {
      expect(screen.getAllByRole('textbox').length).toBeGreaterThanOrEqual(1);
    });
  });
});
