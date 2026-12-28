// Monde 6 : attention, modèle de langue, recherche, notebooks avec un vrai modèle, positionnement et dernier projet boss.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { lecons, lesBoss, notebooks, parcours } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, ouvrirLecon, sansDebordement, semer, sortie, terminee } from './outils.ts';

test('un modèle qui rend l’infini le montre, sans faire peur', async ({ page }) => {
  test.setTimeout(120_000);
  await ouvrirLecon(page, '6-05');
  await allerA(page, 'Exercice 2 sur 3');
  await executer(page);
  await expect(sortie(page)).toContainText('inf', { timeout: 60_000 });
  await expect(sortie(page)).not.toContainText('Warning');
  await sansDebordement(page);
});

test('chaque exemple du Monde 6 s’exécute dans l’app, sans dépasser de l’écran', async ({ page }) => {
  test.setTimeout(240_000);
  for (const { lecon } of lecons.filter((l) => l.monde === 6)) {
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

test('un notebook avec un vrai modèle annonce ce qu’il télécharge, puis se termine', async ({ page }, infos) => {
  // Sans menu Partager, le fichier se télécharge, sur Mac comme sur iPhone.
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: () => false, configurable: true }));
  const { notebook } = notebooks.find((n) => n.notebook.id === 'n4')!;
  await page.goto('#/notebook/n4');
  await sansDebordement(page);
  await expect(page.getByRole('link', { name: 'Retour', exact: true })).toHaveAttribute('href', '#/monde/6');
  for (const m of notebook.modeles) await expect(page.locator('.lecture')).toContainText(m.nom);
  await expect(page.locator('.lecture')).toContainText('aucune de tes phrases n’est envoyée ailleurs');
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger le notebook' }).click();
  const telechargement = await attente;
  expect(telechargement.suggestedFilename()).toBe('pyquest-n4.ipynb');
  const chemin = infos.outputPath('n4.ipynb');
  await telechargement.saveAs(chemin);
  expect(JSON.parse(readFileSync(chemin, 'utf8')).cells.length).toBeGreaterThan(20);
  await expect(page.getByRole('status').filter({ hasText: 'pyquest-n4.ipynb' })).toBeVisible();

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
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'n4')?.terminee).toBeTruthy();
});

test('une réponse qui mêle une phrase et du code se lit d’un trait', async ({ page }) => {
  await page.goto('#/notebook/n6');
  await allerA(page, 'Question 1 sur 3');
  const reponse = page.locator('.option').filter({ hasText: 'Python a appelé' });
  // Le défaut rangeait la fin de la phrase dans une colonne de 22 points, une lettre ou deux par ligne.
  const [code, fin] = await reponse.evaluate((b) => {
    const morceaux = [...b.firstElementChild!.childNodes].slice(1).map((n) => {
      const r = document.createRange();
      r.selectNodeContents(n);
      return r.getBoundingClientRect();
    });
    return morceaux.map((r) => ({ haut: r.top, hauteur: r.height }));
  });
  expect(fin!.hauteur).toBeLessThan(2.5 * code!.hauteur);
});

test('après le Monde 5, l’app propose le Monde 6 sans rien perdre', async ({ page }) => {
  const faites = parcours.mondes.slice(0, 5).flatMap((m) => m.etapes.map((e) => terminee(e.id, 1)));
  await semer(page, faites);
  await page.goto('#/');
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Du texte aux nombres');
  await expect(page.getByText('Tu connais déjà une partie de l’IA ?')).toBeVisible();
  expect((await lireAppareil(page, 'etapes')).length).toBe(faites.length);
});

test('le moteur de recherche se construit du début à la fin', async ({ page }) => {
  test.setTimeout(300_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-6')!;
  await page.goto('#/boss/boss-6');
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
  await expect(page.locator('.plaque.confirme')).toContainText('Archiviste');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-6')?.terminee).toBeTruthy();
});
