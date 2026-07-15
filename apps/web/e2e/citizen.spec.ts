import { test, expect } from '@playwright/test';

const EMAIL = 'sarah.citizen@legalaid.demo';
const PASSWORD = 'Password123';

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(EMAIL);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard');
}

test('citizen sees only their own cases on the dashboard', async ({ page }) => {
  await login(page);
  await expect(page.getByText(/eviction notice/i).first()).toBeVisible();
  await expect(page.getByText(/deposit was not returned/i).first()).toBeVisible();
  await expect(page.getByText(/let go from my job/i)).not.toBeVisible();
});

test('citizen can submit a new case (real backend, no mocks)', async ({ page }) => {
  await login(page);
  await page.getByRole('link', { name: /submit a new problem/i }).click();
  await page.waitForURL('**/cases/new');

  await page.getByLabel('Description').fill(
    'Playwright QA test case: my neighbour has been blocking my driveway for weeks and ignoring requests to stop.',
  );
  await page.getByLabel('City').selectOption({ index: 1 });
  await page.getByLabel(/I understand this is a volunteer service/).check();

  const responsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/v1/cases') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /^submit$/i }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  await page.waitForURL(/\/cases\/[a-f0-9-]+$/);
  await expect(page.getByText(/neighbour has been blocking my driveway/i)).toBeVisible();
});

test('citizen case workspace: messages hide internal notes, documents tab loads, assigned volunteer shown', async ({ page }) => {
  await login(page);
  await page.getByText(/deposit was not returned/i).first().click();
  await page.waitForURL(/\/cases\/[a-f0-9-]+$/);

  await expect(page.getByText('Fatima Volunteer')).toBeVisible();

  await page.getByRole('tab', { name: 'Messages' }).click();
  await expect(page.getByText(/thank you for taking my case/i).first()).toBeVisible();
  await expect(page.getByText(/internal note: this looks straightforward/i)).not.toBeVisible();

  const messageBox = page.locator('textarea');
  await messageBox.fill('Playwright QA: following up on this, thanks for your help.');
  const sendResponse = page.waitForResponse(
    (res) => res.url().includes('/messages') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: /send message/i }).click();
  const response = await sendResponse;
  expect(response.status()).toBe(201);
  await expect(page.getByText(/following up on this, thanks for your help/i)).toBeVisible();

  await page.getByRole('tab', { name: 'Documents' }).click();
  await expect(page.getByText(/court-letter\.pdf/i)).toBeVisible();
});
