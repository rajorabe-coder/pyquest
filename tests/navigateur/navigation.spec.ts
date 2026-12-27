import { expect, test, type Page } from '@playwright/test';
import { allerA, estMobile, semer, terminee } from './outils.ts';

const menu = (page: Page) => page.getByRole('navigation', { name: 'Navigation principale' });
const retour = (page: Page) => page.getByRole('link', { name: 'Retour', exact: true });
const titre = (page: Page) => page.getByRole('heading', { level: 1 });

test('Retour ramène à l’écran précédent, là où on lisait', async ({ page }) => {
  await page.goto('#/');
  await expect(retour(page)).toHaveCount(0);
  await page.getByRole('link', { name: /3\. Socle mathématique/ }).click();
  await expect(titre(page)).toHaveText('Socle mathématique');
  // Sur iPhone, la barre d'onglets laisse sa place. Sur Mac, elle reste en haut.
  await expect(menu(page)).toBeVisible({ visible: !estMobile(page) });

  const fiche = page.getByRole('link', { name: /Probabilité conditionnelle et Bayes/ });
  await fiche.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 200));
  const lecture = await page.evaluate(() => window.scrollY);
  expect(lecture).toBeGreaterThan(0);
  await fiche.click();
  await expect(titre(page)).toHaveText('Probabilité conditionnelle et Bayes');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await retour(page).click();
  await expect(titre(page)).toHaveText('Socle mathématique');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(lecture);
  await retour(page).click();
  await expect(titre(page)).toHaveText('PyQuest');
  await expect(menu(page)).toBeVisible();
});

test('après une étape terminée, Retour ne repasse pas par l’étape', async ({ page }) => {
  await semer(page, [terminee('1-01', 3)]);
  await page.goto('#/');
  await page.getByRole('link', { name: /Commencer/ }).click();
  await allerA(page, 'Retenir');
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect(page.getByText('Leçon terminée')).toBeVisible();
  await page.getByRole('link', { name: /^Suite/ }).click();
  await expect(titre(page)).toHaveText('Conditions');
  await retour(page).click();
  await expect(titre(page)).toHaveText('PyQuest');
});

test('une adresse ouverte directement a aussi son bouton Retour', async ({ page }) => {
  await page.goto('#/diagnostic');
  await retour(page).click();
  await expect(titre(page)).toHaveText('Réglages');
  await page.goto('about:blank');
  await page.goto('#/lecon/1-02');
  await retour(page).click();
  await expect(titre(page)).toHaveText('Bases');
});
