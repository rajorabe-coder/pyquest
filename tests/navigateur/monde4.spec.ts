// Monde 4 : modèles scikit-learn, erreurs expliquées, positionnement en machine learning et projet boss.
import { expect, test } from '@playwright/test';
import { choisirQuestions } from '../../src/progression/positionnement.ts';
import { fiches, lecons, lesBoss, parcours } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, ouvrirLecon, sansDebordement, semer, sortie, terminee, trouverLecon } from './outils.ts';

test('un modèle apprend, prévoit, et une erreur de scikit-learn est expliquée', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('#/lecon/4-02');
  await sansDebordement(page);
  await executer(page);
  await expect(sortie(page)).toContainText('MAE sur le test', { timeout: 60_000 });
  await sansDebordement(page);

  const exercice = trouverLecon('4-02').exercices.find((e) => e.id === 'une-seule-colonne')!;
  if (exercice.type === 'ordre') throw new Error('exercice inattendu');
  await allerA(page, 'Exercice 2 sur 3');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('deux paires de crochets');
  await expect(page.locator('.erreur')).toContainText('ValueError');
  await sansDebordement(page);
  await ecrire(page, exercice.solution);
  await executer(page);
  await expect(page.getByRole('heading', { name: 'Réussi' })).toBeVisible();
});

test('chaque exemple du Monde 4 s’exécute dans l’app, sans dépasser de l’écran', async ({ page }) => {
  test.setTimeout(240_000);
  for (const { lecon } of lecons.filter((l) => l.monde === 4)) {
    await ouvrirLecon(page, lecon.id);
    await expect(page.locator('.atelier .cm-content')).toBeVisible();
    await executer(page);
    await expect(page.locator('.resultat .sortie, .resultat img, .erreur').first(), lecon.id).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.commandes').getByRole('button', { name: /^Exécuter/ }), lecon.id).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.erreur'), lecon.id).toHaveCount(0);
    expect(await page.locator('.resultat').innerText(), lecon.id).not.toContain('Warning');
    await sansDebordement(page);
  }
});

test('après le Monde 3, l’app propose le Monde 4 sans rien perdre, et son test de positionnement', async ({ page }) => {
  const faites = parcours.mondes.slice(0, 3).flatMap((m) => m.etapes.map((e) => terminee(e.id, 1)));
  await semer(page, faites);
  await page.goto('#/');
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Entraînement, test');
  await expect(page.getByText('Tu connais déjà une partie du machine learning ?')).toBeVisible();
  expect((await lireAppareil(page, 'etapes')).length).toBe(faites.length);

  await page.getByRole('link', { name: 'Passe le test de positionnement' }).click();
  await expect(page.getByText('Tu as déjà terminé toutes les étapes écrites.')).toHaveCount(2);
  await page.getByRole('button', { name: 'Commencer le test : Machine learning et IA' }).click();
  // Les questions suivent le parcours : une leçon, puis une fiche.
  const revisions = [trouverLecon('4-01').revision, fiches.find((f) => f.fiche.id === 't4-1')!.fiche.revision];
  for (const q of revisions.flatMap(choisirQuestions)) {
    await page.locator('.option').filter({ has: page.getByText(q.choix[q.bonne]!, { exact: true }) }).click();
    await expect(page.locator('.verdict')).toHaveText('Juste.');
    await sansDebordement(page);
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await page.getByRole('button', { name: 'Arrêter le test' }).click();
  await expect(page.locator('main li')).toHaveCount(2);
  await page.getByRole('link', { name: 'Marquer comme terminées' }).click();
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Métriques de régression');
  await expect(page.getByText('Tu connais déjà')).toHaveCount(0);
});

test('les ventes se prévoient du début à la fin', async ({ page }) => {
  test.setTimeout(240_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-4')!;
  await page.goto('#/boss/boss-4');
  await expect(page.locator('.fichier')).toHaveCount(1);
  await sansDebordement(page);
  for (const [i, exercice] of boss.exercices.entries()) {
    await allerA(page, `Étape ${i + 1} sur ${boss.exercices.length}`);
    await ecrire(page, exercice.solution);
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Réussi' }), exercice.id).toBeVisible({ timeout: 60_000 });
    await sansDebordement(page);
  }
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect(page.locator('.plaque.confirme')).toContainText('Prévisionniste');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-4')?.terminee).toBeTruthy();
});
