import { expect, test } from '@playwright/test';
import type { ExerciceCode, ExerciceOrdre } from '../../src/schemas/contenu.ts';
import { lesBoss } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, sansDebordement, sortie, trouverLecon } from './outils.ts';

const reussi = { name: 'Réussi', exact: true };

test('les lignes se remettent en ordre au doigt, et une erreur se corrige', async ({ page }) => {
  const exercice = trouverLecon('1-03').exercices[1] as ExerciceOrdre;
  await page.goto('#/lecon/1-03');
  await allerA(page, 'Exercice 2 sur 3');
  const reserve = page.getByRole('region', { name: 'Lignes à placer' });
  const ligne = (texte: string) => reserve.getByRole('button').filter({ has: page.getByText(texte.trim(), { exact: true }) });
  const programme = page.getByRole('region', { name: 'Ton programme' });

  // On inverse d'abord les deux premières lignes.
  const { lignes } = exercice;
  await expect(page.getByText(`Encore ${lignes.length} lignes à placer.`)).toBeVisible();
  for (const l of [lignes[1]!, lignes[0]!, ...lignes.slice(2)]) await ligne(l).click();
  await expect(ligne(lignes[0]!)).toHaveAttribute('aria-pressed', 'true');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('stock');
  await sansDebordement(page);

  await programme.getByRole('button', { name: 'Monter la ligne 2' }).click();
  await expect(page.locator('.erreur')).toHaveCount(0);
  await executer(page);
  await expect(sortie(page)).toHaveText('bas\n');
  await expect(page.getByRole('heading', reussi)).toBeVisible();
  await expect(page.getByText('10 XP pour cet exercice')).toBeVisible();

  // Le programme est gardé quand on revient plus tard.
  await page.reload();
  await expect(programme.locator('li')).toHaveCount(lignes.length);

  // Toucher une ligne placée la retire.
  await ligne(lignes[0]!).click();
  await expect(programme.locator('li')).toHaveCount(lignes.length - 1);
});

test('un programme lit un fichier fourni et montre celui qu’il écrit', async ({ page }) => {
  await page.goto('#/lecon/1-11');
  await expect(page.getByText('Cette étape s’appuie sur')).toBeVisible();
  await page.locator('.fichier summary').click();
  await expect(page.locator('.fichier').first()).toContainText('ciment;120;7.5');
  await executer(page);
  await expect(sortie(page)).toContainText('parpaing 300');
  await expect(page.locator('.resultat .fichier')).toContainText('Valeur : 1757.00 euros');
  await sansDebordement(page);
});

test('après la solution, on peut refaire l’exercice sans aide', async ({ page }) => {
  const exercice = trouverLecon('1-02').exercices[0] as ExerciceCode;
  await page.goto('#/lecon/1-02');
  await allerA(page, 'Exercice 1 sur 3');
  for (const nom of ['Voir un indice', 'Voir l’indice 2 sur 3', 'Voir l’indice 3 sur 3', 'Voir la solution expliquée']) {
    await page.getByRole('button', { name: nom }).click();
  }
  await ecrire(page, exercice.solution);
  await executer(page);
  await expect(page.getByText('2 XP pour cet exercice')).toBeVisible();
  await page.getByRole('button', { name: 'Refaire sans aide' }).click();
  await expect(page.locator('.cm-trou')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Voir un indice' })).toBeVisible();
  await ecrire(page, exercice.solution);
  await executer(page);
  await expect(page.getByText('10 XP pour cet exercice')).toBeVisible();
});

test('les erreurs des classes et des raise sont expliquées', async ({ page }) => {
  await page.goto('#/lecon/1-14');
  await ecrire(page, 'class Lot:\n    def vider(n):\n        pass\n\nLot().vider(3)');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('self');
  await ecrire(page, 'class Lot:\n    pass\n\nprint(Lot().stock)');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('Attribut absent de l’objet');
  await ecrire(page, 'raise ValueError("Stock insuffisant")');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('Ton programme a signalé un problème');
});

test('le projet boss se fait du début à la fin', async ({ page }) => {
  test.setTimeout(120_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-1')!;
  await page.goto('#/boss/boss-1');
  await expect(page.locator('.fichier')).toHaveCount(2);
  await sansDebordement(page);
  for (const [i, exercice] of boss.exercices.entries()) {
    await allerA(page, `Étape ${i + 1} sur ${boss.exercices.length}`);
    await ecrire(page, exercice.solution);
    await executer(page);
    await expect(page.getByRole('heading', reussi)).toBeVisible();
    await sansDebordement(page);
  }
  await expect(page.locator('.resultat .fichier')).toContainText('sable : 2 a commander');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Terminer' }).click();
  // 6 étapes à 20 XP, et 50 pour le projet complet.
  await expect(page.locator('.bilan')).toContainText('170 XP');
  await expect(page.locator('.plaque.confirme')).toContainText('Chef de dépôt');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-1')?.terminee).toBeTruthy();
});
