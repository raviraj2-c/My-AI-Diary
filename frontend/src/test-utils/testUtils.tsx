import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';
import { ToastProvider } from '../components/common/Toast';
import { AuthProvider } from '../contexts/AuthContext';
import { DiaryProvider } from '../contexts/DiaryContext';
import { AUTH_KEY, UNLOCKED_KEY } from '../utils/storage';

export interface LoggedInUserSeed {
  id: string;
  name: string;
  email: string;
  token: string;
  settings?: Record<string, unknown>;
}

export function seedLoggedInUser(overrides: Partial<LoggedInUserSeed> = {}): LoggedInUserSeed {
  const user: LoggedInUserSeed = {
    id: overrides.id || 'user_test_1',
    name: overrides.name || 'Test User',
    email: overrides.email || 'test@example.com',
    token: overrides.token || 'fake-jwt-token-for-ui-tests',
    settings: {
      theme: 'light',
      fontSize: 'medium',
      fontFamily: 'inter',
      language: 'en',
      country: 'IN',
      allowAIFeatures: true,
      allowDiaryAI: true,
      isStudent: false,
      ...(overrides.settings || {}),
    },
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify({ user, token: user.token }));
  localStorage.setItem(`minddiary_onboarding_done_${user.id}`, 'true');
  sessionStorage.setItem(UNLOCKED_KEY, 'true');
  return user;
}

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProviderOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
  withAuth?: boolean;
  withDiary?: boolean;
}

export function renderWithProviders(
  ui: React.ReactElement,
  { route = '/', withAuth = false, withDiary = false, ...options }: ProviderOptions = {}
) {
  const queryClient = createTestQueryClient();

  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    let content = children;
    if (withDiary) {
      content = <DiaryProvider>{content}</DiaryProvider>;
    }
    if (withAuth) {
      content = <AuthProvider>{content}</AuthProvider>;
    }
    return (
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <ToastProvider>
            <MemoryRouter initialEntries={[route]}>{content}</MemoryRouter>
          </ToastProvider>
        </I18nextProvider>
      </QueryClientProvider>
    );
  };

  return {
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...options }),
  };
}

export function createMockFetch(routes: Record<string, unknown | ((url: string, init?: RequestInit) => unknown)> = {}) {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const matchedKey = Object.keys(routes).find((k) => url.includes(k));
    if (matchedKey) {
      const handler = routes[matchedKey];
      const payload = typeof handler === 'function' ? await (handler as (u: string, i?: RequestInit) => unknown)(url, init) : handler;
      const status = (payload as { status?: number })?.status || 200;
      const body = (payload as { body?: unknown })?.body !== undefined ? (payload as { body?: unknown }).body : payload;
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ success: true, data: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
}
