import { expect, test } from '@playwright/test';

test('le diagnostic complet passe', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('#/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.goto('#/diagnostic');
  await page.getByRole('button', { name: 'Lancer le test' }).click();
  await expect(page.getByRole('button', { name: 'Relancer le test' })).toBeVisible({ timeout: 200_000 });
  const rapport = await page.locator('.rapport').innerText();
  console.log(rapport);
  // Le stockage durable dépend du navigateur : il n'empêche pas l'app de marcher.
  const echecs = rapport.split('\n').filter((l) => l.startsWith('NON') && !l.includes('Stockage durable'));
  expect(echecs).toEqual([]);
});
