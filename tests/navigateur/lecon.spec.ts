import { expect, test } from '@playwright/test';
import type { ExerciceCode } from '../../src/schemas/contenu.ts';
import { allerA, ecrire, editeur, executer, lecon, sansDebordement, sortie, suivant } from './outils.ts';

test('la leçon se suit du début à la fin', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: /Commencer/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Variables et calculs');

  // Exemple : on l'exécute, on le modifie, on le remet en état.
  await executer(page);
  await expect(sortie(page)).toContainText('360.0');
  await expect(page.getByRole('heading', { name: 'À essayer' })).toBeVisible();
  await ecrire(page, lecon.exemple.code.replace('48', '100'));
  await executer(page);
  await expect(sortie(page)).toContainText('750.0');
  await page.getByRole('button', { name: 'Remettre le code de départ' }).click();
  await expect(editeur(page)).toContainText('quantite = 48');
  await sansDebordement(page);

  // Prédiction : une mauvaise réponse ne bloque rien, et Python donne la vraie.
  await suivant(page);
  await page.getByRole('button', { name: '-30', exact: true }).click();
  await expect(sortie(page)).toHaveText('90\n');
  await expect(page.getByText('Ce n’était pas ça')).toBeVisible();
  await page.getByRole('button', { name: '90', exact: true }).click();
  await expect(page.getByText('Bien vu.')).toBeVisible();
  await sansDebordement(page);

  // Exercices : le code de départ échoue, la solution passe.
  for (const exercice of lecon.exercices as ExerciceCode[]) {
    await suivant(page);
    await expect(page.getByRole('heading', { level: 2, name: exercice.titre })).toBeVisible();
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Pas encore' })).toBeVisible();
    await ecrire(page, exercice.solution);
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Réussi', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Une solution possible' })).toBeVisible();
    await sansDebordement(page);
  }

  await suivant(page);
  await expect(page.getByText('En trois lignes')).toBeVisible();
  await page.getByRole('link', { name: 'Terminer' }).click();
  // Trois exercices à 10 XP, et 20 pour l'étape complète.
  await expect(page.locator('.bilan')).toContainText('50 XP');
  await expect(page.getByText('Prochaine révision : dans 7 jours')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Suite/ })).toHaveText(/Types et textes/);
  await sansDebordement(page);
  await page.getByRole('link', { name: 'Retour au parcours' }).click();
  await expect(page.getByRole('img', { name: /1 étapes? terminées? sur/ })).toBeVisible();
});

test('les indices arrivent un par un, puis la solution', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await allerA(page, 'Exercice 1 sur 3');
  await page.getByRole('button', { name: 'Voir un indice' }).click();
  await expect(page.locator('.indices li')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /solution/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Voir l’indice 2 sur 3' }).click();
  await page.getByRole('button', { name: 'Voir l’indice 3 sur 3' }).click();
  await page.getByRole('button', { name: 'Voir la solution expliquée' }).click();
  await expect(page.locator('.solution .cm-content')).toContainText('quantite * prix_unitaire');
});

test('une erreur est expliquée en français, avec le message de Python', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await ecrire(page, 'quantite = 48\nprint(quantitee)');
  await executer(page);
  const erreur = page.locator('.erreur');
  await expect(erreur).toContainText('ligne 2');
  await expect(erreur).toContainText('quantitee');
  await expect(erreur.locator('pre')).toContainText("NameError: name 'quantitee' is not defined");
  await expect(page.locator('.cm-ligne-erreur')).toContainText('print(quantitee)');
});

test('le code écrit et la page en cours survivent à la fermeture', async ({ page, context }) => {
  await page.goto('#/lecon/1-01');
  await allerA(page, 'Exercice 2 sur 3');
  await ecrire(page, 'prix_moyen = 9\nprint("mon essai")');
  await page.waitForTimeout(600);
  await page.close();
  const retour = await context.newPage();
  await retour.goto('#/lecon/1-01');
  await expect(editeur(retour)).toContainText('mon essai');
  await retour.goto('#/');
  await expect(retour.getByRole('link', { name: /Reprendre/ })).toBeVisible();
});
