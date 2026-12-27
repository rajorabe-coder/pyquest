// Monde 5 : réseaux en numpy, notebooks PyTorch à télécharger, positionnement en deep learning et projet boss.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { lecons, lesBoss, notebooks, parcours } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, ouvrirLecon, sansDebordement, semer, sortie, terminee } from './outils.ts';

test('une couche se calcule, et des tailles qui ne vont pas ensemble sont expliquées', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('#/lecon/5-01');
  await sansDebordement(page);
  await executer(page);
  await expect(sortie(page)).not.toBeEmpty({ timeout: 60_000 });
  await ecrire(page, 'import numpy as np\nX = np.ones((4, 2))\nW = np.ones((3, 2))\nprint(X @ W)');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('Tailles qui ne s’emboîtent pas');
  await expect(page.locator('.erreur')).toContainText('A a 2 colonnes et B a 3 lignes');
  await sansDebordement(page);
});

test('chaque exemple du Monde 5 s’exécute dans l’app, sans dépasser de l’écran', async ({ page }) => {
  test.setTimeout(240_000);
  for (const { lecon } of lecons.filter((l) => l.monde === 5)) {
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

test('un notebook se télécharge, se lit et se termine dans l’app', async ({ page }, infos) => {
  // Sans menu Partager, le fichier se télécharge, sur Mac comme sur iPhone.
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: () => false, configurable: true }));
  const { notebook } = notebooks.find((n) => n.notebook.id === 'n1')!;
  await page.goto('#/notebook/n1');
  await sansDebordement(page);
  await expect(page.getByRole('link', { name: 'Retour', exact: true })).toHaveAttribute('href', '#/monde/5');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le notebook' }).click();
  const telechargement = await attente;
  expect(telechargement.suggestedFilename()).toBe('pyquest-n1.ipynb');
  const chemin = infos.outputPath('n1.ipynb');
  await telechargement.saveAs(chemin);
  expect(JSON.parse(readFileSync(chemin, 'utf8')).cells.length).toBeGreaterThan(20);
  await expect(page.getByRole('status').filter({ hasText: 'pyquest-n1.ipynb' })).toBeVisible();

  for (const [i, partie] of notebook.parties.entries()) {
    await allerA(page, `Partie ${i + 1} sur ${notebook.parties.length}`);
    await expect(page.getByRole('heading', { name: partie.titre })).toBeVisible();
    for (const s of await page.locator('details.approfondir > summary').all()) await s.click();
    await sansDebordement(page);
  }
  for (const [i, exercice] of notebook.exercices.entries()) {
    await allerA(page, `Question ${i + 1} sur ${notebook.exercices.length}`);
    // Attendre la bonne page : sinon le test peut toucher une réponse de la question d'avant.
    await expect(page.getByRole('heading', { name: exercice.titre })).toBeVisible();
    if (exercice.type === 'numerique') {
      await page.getByRole('textbox').fill(String(exercice.reponse).replace('.', ','));
      await page.getByRole('button', { name: 'Vérifier' }).click();
    } else {
      await page.locator('.option').filter({ hasText: exercice.choix[exercice.bonne]!.replaceAll('`', '') }).click();
    }
    await expect(page.getByText(/^(Juste|Réussi)/).first(), exercice.id).toBeVisible();
  }
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'n1')?.terminee).toBeTruthy();
});

test('après le Monde 4, l’app propose le Monde 5 sans rien perdre', async ({ page }) => {
  const faites = parcours.mondes.slice(0, 4).flatMap((m) => m.etapes.map((e) => terminee(e.id, 1)));
  await semer(page, faites);
  await page.goto('#/');
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Neurone, couche et dimensions');
  await expect(page.getByText('Tu connais déjà une partie du deep learning ?')).toBeVisible();
  expect((await lireAppareil(page, 'etapes')).length).toBe(faites.length);
});

test('les retards se prédisent du début à la fin', async ({ page }) => {
  test.setTimeout(300_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-5')!;
  await page.goto('#/boss/boss-5');
  await expect(page.locator('.fichier')).toHaveCount(3);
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
  await expect(page.locator('.plaque.confirme')).toContainText('Éclaireur');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-5')?.terminee).toBeTruthy();
});
