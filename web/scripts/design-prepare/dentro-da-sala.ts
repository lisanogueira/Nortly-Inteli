import type { Page } from 'playwright-core';

export default async function prepare(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Entrar na sala' }).click();
  await page.getByRole('timer').waitFor();
}
