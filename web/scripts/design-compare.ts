import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchBrowser } from './browser.ts';
import { designScreens } from './design-screens.ts';

console.log('design:compare pede o app em npm run dev com a API local e o seed');

const root = join(import.meta.dirname, '..');
const outDir = join(root, 'design-diff', 'compare');
const only = process.argv.slice(2);

function dataUrl(path: string): string {
  return `data:image/png;base64,${readFileSync(path).toString('base64')}`;
}

async function main(): Promise<void> {
  mkdirSync(outDir, { recursive: true });
  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 2960, height: 1000 } });
  for (const screen of designScreens) {
    if (only.length > 0 && !only.includes(screen.name)) continue;
    const design = join(root, 'design-source', 'web', `${screen.name}.png`);
    const app = join(root, 'design-diff', 'app', `${screen.name}.png`);
    if (!existsSync(design) || !existsSync(app)) continue;
    await page.setContent(
      `<body style="margin:0;background:#000;display:flex;gap:40px;padding:20px;font:16px system-ui;color:#fff">
        <figure style="margin:0"><figcaption>design</figcaption><img src="${dataUrl(design)}"></figure>
        <figure style="margin:0"><figcaption>app</figcaption><img src="${dataUrl(app)}"></figure>
      </body>`,
    );
    await page.screenshot({ path: join(outDir, `${screen.name}.png`), fullPage: true });
    console.log(`compare: ${screen.name}`);
  }
  await browser.close();
}

await main();
