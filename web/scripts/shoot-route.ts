import { dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { dismissStickerReveals, launchBrowser, signInWithEmail, skipTours } from './browser.ts';

console.log('shoot-route pede o app em npm run dev');

const [path = '/', output = 'design-diff/route.png', widthArg = '1440'] = process.argv.slice(2);
const baseUrl = process.env['APP_URL'] ?? 'http://127.0.0.1:5180';

const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: Number(widthArg), height: 900 } });
if (process.env['ANON'] === 'true') {
  await page.goto(`${baseUrl}/entrar`);
  await skipTours(page);
} else {
  await signInWithEmail(
    page,
    baseUrl,
    process.env['LOGIN_EMAIL'] ?? process.env['EMAIL'],
    process.env['LOGIN_PASSWORD'],
  );
}
await page.goto(`${baseUrl}${path}`);
await page.waitForLoadState('networkidle');
if (process.env['ANON'] !== 'true') await dismissStickerReveals(page);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(2500);
mkdirSync(dirname(output), { recursive: true });
await page.screenshot({ path: output, fullPage: true, animations: 'disabled' });
console.log(`ok ${path} -> ${output}`);
await browser.close();
