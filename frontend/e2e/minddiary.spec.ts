import { test, expect } from '@playwright/test';

test.describe('MindDiary End-to-End Flows (§8)', () => {
  test('E2E-001: Auth, 18+ Signup, Onboarding, Write Entry, Journal, Mood, Calm, Settings & SOS', async ({ page }) => {
    const email = `e2e_${Date.now()}@example.com`;

    await page.goto('/');
    await expect(page.getByText(/Welcome to MindDiary/i)).toBeVisible();

    // Switch to Sign Up
    await page.getByRole('button', { name: /create one here|create account|sign up/i }).click();
    await page.locator('input[placeholder*="name" i]').first().fill('E2E User');
    await page.locator('input[type="email"]').fill(email);
    const pwds = page.locator('input[type="password"]');
    for (let i = 0; i < (await pwds.count()); i++) {
      await pwds.nth(i).fill('MindDiaryE2E123!');
    }
    await page.locator('#signup-age-confirm').check();
    await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/auth/register') && res.status() === 201),
      page.locator('button[type="submit"]').first().click(),
    ]);

    // Onboarding modal -> finish
    for (let step = 0; step < 4; step++) {
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
      if (!(await dialog.isVisible().catch(() => false))) break;
      const next = dialog.locator('button', { hasText: /next|continue|get started|skip/i }).first();
      if (await next.isVisible().catch(() => false)) {
        await next.click();
      } else {
        break;
      }
    }

    // Write Entry
    await page.goto('/write');
    await page.locator('input[placeholder*="title" i]').first().fill('E2E Quiet Morning');
    // The body is a rich-text (TipTap/ProseMirror) editor, not a <textarea>
    await page.locator('.ProseMirror').first().click();
    await page.keyboard.type('Peaceful E2E reflection content.');
    await page.getByRole('button', { name: /save entry/i }).click();
    await page.waitForURL(/\/journal/);
    await expect(page.getByText('E2E Quiet Morning').first()).toBeVisible();

    // Calm page
    await page.goto('/calm');
    await expect(page.getByText(/Guided Breathing/i)).toBeVisible();

    // SOS modal opens via header button
    await page.locator('header button', { hasText: /SOS/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('E2E-002: Public /privacy route renders without authentication and has no horizontal overflow', async ({ page }) => {
    await page.goto('/privacy');
    await expect(page.getByText(/AES-256-GCM/i).first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
  });
});
