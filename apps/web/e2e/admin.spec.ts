import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 1400 } });

async function login(page: import('@playwright/test').Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Password123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL(/\/(dashboard|reports)/);
}

test('admin dashboard redirects to reports and shows real chart data', async ({ page }) => {
  await login(page, 'admin@legalaid.demo');
  await page.waitForURL('**/reports');

  const caseVolumeResponse = await page.waitForResponse((res) => res.url().includes('/reports/case-volume'));
  expect(caseVolumeResponse.status()).toBe(200);
  const body = await caseVolumeResponse.json();
  expect(Array.isArray(body)).toBe(true);
  expect(body.length).toBeGreaterThan(0);

  await expect(page.getByRole('heading', { name: /resolution time/i })).toBeVisible();
  await expect(page.getByText(/outcome/i).first()).toBeVisible();
  await expect(page.getByText(/utilisation|utilization/i).first()).toBeVisible();
});

test('admin can create a new supervisor account', async ({ page }) => {
  await login(page, 'admin@legalaid.demo');
  await page.goto('/users');
  await page.waitForURL('**/users');

  await page.getByRole('button', { name: /^create user$/i }).click();
  const uniqueEmail = `qa-supervisor-${Date.now()}@legalaid.demo`;
  await page.getByLabel('Name').fill('QA Test Supervisor');
  await page.getByLabel('Email').fill(uniqueEmail);
  await page.getByLabel('Password', { exact: true }).fill('Qa7$xkPlv9wZ');
  await page.getByLabel('Role').selectOption('supervisor');
  await page.getByLabel('Supervised city').selectOption({ index: 1 });
  await page.getByLabel('Supervised domain').selectOption({ index: 1 });

  const createResponse = page.waitForResponse((res) => res.url().endsWith('/users') && res.request().method() === 'POST');
  await page.getByRole('button', { name: /create account/i }).click();
  const response = await createResponse;
  expect(response.status()).toBe(201);
  await expect(page.getByText(uniqueEmail)).toBeVisible();
});

test('admin sees all cases regardless of scope', async ({ page }) => {
  const casesResponse = page.waitForResponse((res) => res.url().includes('/api/v1/cases?') || res.url().endsWith('/api/v1/cases'));
  await login(page, 'admin@legalaid.demo');
  await page.goto('/cases');
  const body = await (await casesResponse).json();
  // David supervises only city-c/employment+immigration+other; Priya only city-a/city-b
  // tenancy+family. Admin has no scope filter at all, so the total across every
  // domain/city should exceed what either single supervisor could ever see.
  const domains = new Set(body.items.map((c: { domain: string | null }) => c.domain));
  expect(domains.size).toBeGreaterThanOrEqual(3);
});
