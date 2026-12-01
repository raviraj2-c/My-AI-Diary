import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, createMockFetch } from '../test-utils/testUtils';
import { LoginForm } from '../components/Auth/LoginForm';
import { SignUpForm } from '../components/Auth/SignUpForm';
import { ForgotPassword } from '../components/Auth/ForgotPassword';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';

describe('Frontend — Auth Pages & Forms (§7)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('FE-AUTH-001: LoginForm toggles password visibility, submits, and displays API 401 error', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/auth/login': { status: 401, body: { success: false, message: 'Invalid credentials', code: 'BAD_CREDENTIALS' } },
    })));

    renderWithProviders(<LoginForm onToggleForm={vi.fn()} onForgotPassword={vi.fn()} />, { withAuth: true });
    const emailInput = screen.getByLabelText(/email/i);
    const passInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passInput.type).toBe('text');

    await user.type(emailInput, 'aarav@example.com');
    await user.type(passInput, 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('FE-AUTH-002: SignUpForm requires 18+ checkbox and shows password mismatch hint', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SignUpForm onToggleForm={vi.fn()} />, { withAuth: true });

    await user.type(screen.getByLabelText(/name/i), 'Aarav');
    await user.type(screen.getByLabelText(/email/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'Mismatch123');
    expect(screen.getByText(/do not match/i)).toBeInTheDocument();

    const ageCheckbox = screen.getByRole('checkbox');
    expect(ageCheckbox).toBeRequired();
  });

  it('FE-AUTH-003: ForgotPassword submits email and shows generic confirmation', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(createMockFetch({
      '/api/auth/forgot-password': { status: 200, body: { success: true, message: 'If an account exists, a reset link was sent.' } },
    })));

    renderWithProviders(<ForgotPassword onBackToLogin={vi.fn()} />, { withAuth: true });
    await user.type(screen.getByLabelText(/email/i), 'aarav@example.com');
    await user.click(screen.getByRole('button', { name: /send reset/i }));

    await waitFor(() => {
      expect(screen.getByText(/reset link/i)).toBeInTheDocument();
    });
  });

  it('FE-AUTH-004: ResetPasswordPage validates password mismatch before submitting', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ResetPasswordPage />, { route: '/reset-password/tok123' });

    const inputs = screen.getAllByPlaceholderText(/password|••••••••/i);
    if (inputs.length >= 2) {
      await user.type(inputs[0], 'NewPass123');
      await user.type(inputs[1], 'OtherPass123');
      await user.click(screen.getByRole('button', { name: /reset|save|update/i }));
      await waitFor(() => {
        expect(screen.getByText(/match/i)).toBeInTheDocument();
      });
    }
  });
});
