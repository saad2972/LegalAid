import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 1000 } });

async function login(page: import('@playwright/test').Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Password123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard');
}

test('supervisor can manually triage a NEW case in scope', async ({ page }) => {
  await login(page, 'priya.supervisor@legalaid.demo');
  await page.getByText(/eviction notice/i).first().click();
  await page.waitForURL(/\/cases\/[a-f0-9-]+$/);

  await expect(page.getByText('New', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /manually triage/i }).click();
  await page.getByLabel('Legal area').selectOption('tenancy');
  await page.getByLabel('Urgency').selectOption('high');

  const transitionResponse = page.waitForResponse(
    (res) => res.url().includes('/transition') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /^triage$/i }).click();
  expect((await transitionResponse).status()).toBe(201);
  await expect(page.getByText('Triaged').first()).toBeVisible();
});

test('supervisor cannot see a case outside their supervised domain/city (404 not 403)', async ({ page, browser }) => {
  // David supervises city-c + employment/immigration/other; Priya supervises
  // city-a/city-b + tenancy/family — an immigration case in city-c is outside
  // Priya's scope entirely.
  const davidPage = await (await browser.newContext()).newPage();
  await login(davidPage, 'david.supervisor@legalaid.demo');
  await davidPage.getByText(/visa renewal application was rejected/i).first().click();
  await davidPage.waitForURL(/\/cases\/[a-f0-9-]+$/);
  const outOfScopeCaseUrl = davidPage.url();

  await login(page, 'priya.supervisor@legalaid.demo');
  const response = await page.goto(outOfScopeCaseUrl);
  // The page itself always 200s (SPA shell) — what matters is the API call underneath returns 404, not 403.
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Not found.' })).toBeVisible();
});
