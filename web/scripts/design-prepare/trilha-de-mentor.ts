import type { Page } from 'playwright-core';
import { signInWithEmail } from '../browser.ts';

export default async function prepare(page: Page): Promise<void> {
  const origin = new URL(page.url()).origin;
  await page.context().clearCookies();
  await signInWithEmail(page, origin, 'carla@nortly.dev');
  await page.goto(`${origin}/mentoria/trilha`);
  const trailName = page.getByLabel('Nome da trilha');
  if (!(await trailName.isVisible())) return;
  await trailName.fill('Back-end com foco em APIs');
  await page.getByLabel('Nome da etapa 1').fill('Fundamentos de API');
  await page.getByRole('button', { name: 'Adicionar etapa' }).click();
  await page.getByLabel('Nome da etapa 2').fill('Autenticação');
}
