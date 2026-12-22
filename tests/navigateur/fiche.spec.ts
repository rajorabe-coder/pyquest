import { expect, test } from '@playwright/test';
import { allerA, ecrire, executer, fiche, sansDebordement, sortie } from './outils.ts';

test('la fiche se suit du début à la fin', async ({ page }) => {
  await page.goto('#/fiche/m1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Indices, somme et produit');
  await sansDebordement(page);

  // Toucher un symbole dans la formule affiche sa définition.
  await allerA(page, 'La formule');
  await page.locator('.formule.bloc [data-symbole="somme"]').first().click();
  const definition = page.getByRole('dialog', { name: /^Symbole/ });
  await expect(definition).toBeVisible();
  await definition.getByRole('button', { name: 'Fermer' }).click();
  await expect(definition).toHaveCount(0);
  await sansDebordement(page);

  // Le calcul à la main se dévoile ligne par ligne.
  await allerA(page, 'À la main');
  const calcul = page.locator('.calcul').first();
  await expect(calcul.locator('li')).toHaveCount(1);
  await calcul.getByRole('button', { name: 'Ligne suivante' }).click();
  await expect(calcul.locator('li')).toHaveCount(2);
  const toutAfficher = page.getByRole('button', { name: 'Tout afficher' });
  while (await toutAfficher.count()) await toutAfficher.first().click();
  await sansDebordement(page);

  // Python trouve exactement la sortie annoncée dans la fiche.
  await allerA(page, 'En Python');
  await executer(page);
  await expect(sortie(page)).toHaveText(`${fiche.python.sortie.trimEnd()}\n`);

  // Le curseur change la formule et le résultat.
  await allerA(page, 'Manipuler');
  const avant = await page.locator('.graphique').innerText();
  await page.locator('.curseurs input').last().press('ArrowLeft');
  await expect.poll(() => page.locator('.graphique').innerText()).not.toBe(avant);
  await sansDebordement(page);

  await allerA(page, 'Exercice 1 sur 3');
  await page.getByLabel('Ta réponse').fill('17');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByRole('status')).toContainText('Pas encore');
  await page.getByLabel('Ta réponse').fill('16,0');
  await page.getByRole('button', { name: 'Vérifier' }).click();
  await expect(page.getByRole('status')).toContainText('Réussi');

  await allerA(page, 'Exercice 2 sur 3');
  await page.getByRole('button', { name: 'Ligne 2' }).click();
  await expect(page.getByRole('status')).toContainText('Réussi');
  await sansDebordement(page);

  await allerA(page, 'Exercice 3 sur 3');
  const dernier = fiche.exercices[2]!;
  if (!('solution' in dernier)) throw new Error('exercice de code attendu');
  await ecrire(page, dernier.solution);
  await executer(page);
  await expect(page.getByRole('heading', { name: 'Réussi', exact: true })).toBeVisible();

  await allerA(page, 'Retenir');
  for (const plus of await page.locator('.approfondir summary').all()) await plus.click();
  await sansDebordement(page);
});
