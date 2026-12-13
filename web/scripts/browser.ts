import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';

function findChromium(): string | undefined {
  const fromEnv = process.env['CHROME_PATH'];
  if (fromEnv && existsSync(fromEnv)) return fromEnv;
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!existsSync(cache)) return undefined;
  const builds = readdirSync(cache)
    .filter((name) => /^chromium-\d+$/.test(name))
    .sort()
    .reverse();
  for (const build of builds) {
    const app = join(
      cache,
      build,
      'chrome-mac-arm64',
      'Google Chrome for Testing.app',
      'Contents',
      'MacOS',
      'Google Chrome for Testing',
    );
    if (existsSync(app)) return app;
  }
  return undefined;
}

export async function launchBrowser(): Promise<Browser> {
  const executablePath = findChromium();
  return chromium.launch(executablePath ? { executablePath } : {});
}

const tourScreens = ['trail', 'progress', 'album', 'community', 'ai', 'profile'];
const maxRevealDismissals = 20;

export async function skipTours(page: Page): Promise<void> {
  await page.evaluate((screens) => {
    window.localStorage.setItem('nortly-tours-seen', JSON.stringify(screens));
  }, tourScreens);
}

export async function signInWithEmail(
  page: Page,
  baseUrl: string,
  email = 'ana@nortly.dev',
  password = 'nortly123',
): Promise<void> {
  await page.goto(`${baseUrl}/entrar`);
  await skipTours(page);
  await page.getByRole('button', { name: 'Entrar com e-mail' }).click();
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL((url) => url.pathname !== '/entrar');
}

export async function dismissStickerReveals(page: Page): Promise<void> {
  const reveal = page.locator('[data-sticker-reveal]');
  for (let attempt = 0; attempt < maxRevealDismissals; attempt += 1) {
    if (!(await reveal.isVisible())) return;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
}
