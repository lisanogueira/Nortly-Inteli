import type { Page } from 'playwright-core';

export default async function prepare(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.localStorage.clear();
  });
  await page.goto('http://127.0.0.1:5180/onboarding');
  await page.waitForLoadState('networkidle');
}
