import { expect, test } from '@playwright/test';
import { ecrire, executer, sortie } from './outils.ts';

test('une boucle infinie est arrêtée après 10 s et Python repart', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await executer(page);
  await expect(sortie(page)).toContainText('360.0');

  await ecrire(page, 'print("avant")\nwhile True:\n    pass');
  const debut = Date.now();
  await executer(page);
  await expect(page.getByRole('heading', { name: 'Arrêté après 10 secondes' })).toBeVisible();
  const duree = Date.now() - debut;
  expect(duree).toBeGreaterThan(9_000);
  expect(duree).toBeLessThan(16_000);
  await expect(sortie(page)).toContainText('avant');

  await ecrire(page, 'print(6 * 7)');
  await executer(page);
  await expect(sortie(page)).toHaveText('42\n');
});

test('le bouton Arrêter coupe un programme trop long', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await ecrire(page, 'print("parti")\nwhile True:\n    pass');
  await executer(page);
  await expect(sortie(page)).toContainText('parti');
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await expect(page.getByText('Programme arrêté.')).toBeVisible();
});

test('un affichage sans fin ne bloque pas la page', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await ecrire(page, 'while True:\n    print("encore")');
  await executer(page);
  await expect(page.getByRole('heading', { name: 'Arrêté après 10 secondes' })).toBeVisible();
  expect((await sortie(page).textContent())!.length).toBeLessThan(25_000);
});
