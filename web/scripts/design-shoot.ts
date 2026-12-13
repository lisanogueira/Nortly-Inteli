import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { dismissStickerReveals, launchBrowser, signInWithEmail } from './browser.ts';
import { designScreens } from './design-screens.ts';

console.log('design:shoot pede o app em npm run dev com a API local e o seed');

const baseUrl = process.env['APP_URL'] ?? 'http://127.0.0.1:5180';
const outDir = join(import.meta.dirname, '..', 'design-diff', 'app');
const only = process.argv.slice(2);

async function signIn(page: Page): Promise<void> {
  await signInWithEmail(page, baseUrl);
}

async function prepare(page: Page, name: string): Promise<void> {
  const file = join(import.meta.dirname, 'design-prepare', `${name}.ts`);
  if (!existsSync(file)) return;
  const module = (await import(file)) as { default: (page: Page) => Promise<void> };
  await module.default(page);
}

async function main(): Promise<void> {
  mkdirSync(outDir, { recursive: true });
  const browser = await launchBrowser();
  for (const screen of designScreens) {
    if (only.length > 0 && !only.includes(screen.name)) continue;
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    if (screen.authenticated) await signIn(page);
    await page.goto(`${baseUrl}${screen.path}`);
    await page.waitForLoadState('networkidle');
    if (screen.authenticated) await dismissStickerReveals(page);
    await prepare(page, screen.name);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    await page.screenshot({
      path: join(outDir, `${screen.name}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    console.log(`app: ${screen.name}`);
    await context.close();
  }
  await browser.close();
}

await main();
