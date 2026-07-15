import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 1400 } });

const PASSWORD = 'Password123';

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard');
}

test('volunteer can claim a matching case from the queue, then release it', async ({ page }) => {
  await login(page, 'fatima.volunteer@legalaid.demo');

  await expect(page.getByText(/former partner is refusing/i).first()).toBeVisible();
  await page.getByText(/former partner is refusing/i).first().click();
  await page.waitForURL(/\/cases\/[a-f0-9-]+$/);

  const claimResponse = page.waitForResponse((res) => res.url().includes('/claim') && res.request().method() === 'POST');
  await page.getByRole('button', { name: /^claim$/i }).click();
  expect((await claimResponse).status()).toBe(201);
  await expect(page.getByRole('button', { name: /^release$/i })).toBeVisible();

  const releaseResponse = page.waitForResponse((res) => res.url().includes('/release') && res.request().method() === 'POST');
  await page.getByRole('button', { name: /^release$/i }).click();
  expect((await releaseResponse).status()).toBe(201);
  await expect(page.getByRole('button', { name: /^claim$/i })).toBeVisible();
});

test('full outcome lifecycle: volunteer starts work + submits outcome, supervisor confirms it', async ({ browser }) => {
  const volunteerPage = await (await browser.newContext()).newPage();
  await login(volunteerPage, 'fatima.volunteer@legalaid.demo');

  await volunteerPage.getByText(/deposit was not returned/i).first().click();
  await volunteerPage.waitForURL(/\/cases\/[a-f0-9-]+$/);
  const caseUrl = volunteerPage.url();

  // Case may already be IN_PROGRESS from a prior run — only start work if it's still ASSIGNED.
  const startButton = volunteerPage.getByRole('button', { name: /start work/i });
  const submitOutcomeButton = volunteerPage.getByRole('button', { name: /submit outcome/i });
  await expect(startButton.or(submitOutcomeButton)).toBeVisible({ timeout: 10000 });

  if (await startButton.isVisible().catch(() => false)) {
    const transitionResponse = volunteerPage.waitForResponse(
      (res) => res.url().includes('/transition') && res.request().method() === 'POST',
    );
    await startButton.click();
    expect((await transitionResponse).status()).toBe(201);
  }

  await expect(submitOutcomeButton).toBeVisible();
  await volunteerPage.getByRole('button', { name: /submit outcome/i }).click();
  await volunteerPage.getByLabel('Outcome', { exact: true }).selectOption('favourable');
  await volunteerPage.getByLabel('Notes').fill('Playwright QA: landlord agreed to return the deposit in full.');

  const outcomeResponse = volunteerPage.waitForResponse(
    (res) => res.url().includes('/outcome') && !res.url().includes('/confirm') && res.request().method() === 'POST',
  );
  const submitButton = volunteerPage.getByRole('button', { name: /^submit$/i });
  await submitButton.scrollIntoViewIfNeeded();
  await submitButton.click({ force: true });
  expect((await outcomeResponse).status()).toBe(201);

  const supervisorPage = await (await browser.newContext()).newPage();
  await login(supervisorPage, 'priya.supervisor@legalaid.demo');
  await supervisorPage.goto(caseUrl);

  await expect(supervisorPage.getByRole('button', { name: /confirm outcome/i })).toBeVisible();
  const confirmResponse = supervisorPage.waitForResponse(
    (res) => res.url().includes('/outcome/confirm') && res.request().method() === 'POST',
  );
  await supervisorPage.getByRole('button', { name: /confirm outcome/i }).click();
  expect((await confirmResponse).status()).toBe(201);
  await expect(supervisorPage.getByText('Resolved').first()).toBeVisible();
});
