// Monde 2 : tableaux pandas, graphiques, révision avec une bibliothèque et projet boss.
import { expect, test, type Page } from '@playwright/test';
import { lesBoss } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, sansDebordement, semer, sortie, terminee, trouverLecon } from './outils.ts';

const images = (page: Page) => page.locator('.resultat img');

/** Un long programme se lit en entier : aucune ligne coupée à droite, aucun grand vide. */
async function editeurLisible(page: Page) {
  const mesures = await page.locator('.atelier .cm-editor').evaluate((e) => {
    const defileur = e.querySelector('.cm-scroller')!;
    const hauteurs = [...e.querySelectorAll('.cm-line')].map((l) => l.getBoundingClientRect().height);
    return { depasse: defileur.scrollWidth - defileur.clientWidth, plusHaute: Math.max(...hauteurs) };
  });
  expect(mesures.depasse, 'le code dépasse à droite').toBeLessThanOrEqual(0);
  expect(mesures.plusHaute, 'une ligne de code est étirée').toBeLessThan(120);
}

test('un tableau pandas garde ses colonnes alignées et défile dans son cadre', async ({ page }) => {
  await page.goto('#/lecon/2-05');
  await executer(page);
  const tableau = sortie(page);
  await expect(tableau).toContainText('commande  depot produit  quantite  prix');
  await expect(tableau).toHaveCSS('white-space', 'pre');
  await sansDebordement(page);
  // La police vient de l'appareil, et sa largeur change d'une machine à l'autre : de grandes lettres font déborder le tableau partout.
  await tableau.evaluate((n) => (n.style.fontSize = '3rem'));
  expect(await tableau.evaluate((n) => n.scrollWidth > n.clientWidth), 'le tableau défile dans son cadre').toBe(true);
  await sansDebordement(page);
});

test('chaque plt.show() affiche un graphique, qui tient dans la page', async ({ page }) => {
  await page.goto('#/lecon/2-11');
  await executer(page);
  await expect(images(page)).toHaveCount(2);
  expect(await images(page).first().evaluate((n: HTMLImageElement) => n.naturalWidth)).toBeGreaterThan(600);
  await sansDebordement(page);

  // Un graphique non trié est refusé, avec un conseil. Trié, il est accepté.
  const exercice = trouverLecon('2-11').exercices[1]!;
  if (exercice.type === 'ordre') throw new Error('exercice inattendu');
  await allerA(page, 'Exercice 2 sur 3');
  await executer(page);
  await expect(images(page)).toHaveCount(1);
  await expect(page.getByText('On attend les mois de 1 à 6')).toBeVisible();
  await ecrire(page, exercice.solution);
  await executer(page);
  await expect(page.getByRole('heading', { name: 'Réussi' })).toBeVisible();
});

test('une erreur de pandas est expliquée en français', async ({ page }) => {
  await page.goto('#/lecon/2-05');
  await ecrire(page, 'import pandas as pd\ndf = pd.read_csv("commandes.csv", sep=";")\nprint(df["Depot"])');
  await executer(page);
  await expect(page.locator('.erreur')).toContainText('Colonne introuvable');
  await expect(page.locator('.erreur')).toContainText('KeyError');
  await sansDebordement(page);
});

test('une question de révision lance pandas', async ({ page }) => {
  await semer(page, [terminee('2-07', 7)]);
  await page.goto('#/revision');
  await page.getByRole('button', { name: 'Commencer' }).click();
  const question = trouverLecon('2-07').revision[0]!;
  await page.getByRole('button', { name: question.choix[question.bonne]!, exact: true }).click();
  await expect(page.locator('.verdict')).toContainText('Juste');
  await page.getByRole('button', { name: 'Lancer ce code' }).click();
  await expect(sortie(page)).toHaveText(`${question.choix[question.bonne]}\n`);
});

test('le tableau de bord se fait du début à la fin', async ({ page }) => {
  test.setTimeout(180_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-2')!;
  await page.goto('#/boss/boss-2');
  await expect(page.locator('.fichier')).toHaveCount(2);
  await sansDebordement(page);
  for (const [i, exercice] of boss.exercices.entries()) {
    await allerA(page, `Étape ${i + 1} sur ${boss.exercices.length}`);
    await editeurLisible(page);
    await ecrire(page, exercice.solution);
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Réussi' })).toBeVisible();
    await expect(images(page)).toHaveCount(exercice.id === 'dessiner' ? 3 : 0);
    await sansDebordement(page);
  }
  await expect(page.locator('.resultat .fichier').filter({ hasText: 'bilan.csv' })).toContainText('pau;7529.35;23');
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect(page.locator('.plaque.confirme')).toContainText('Analyste');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-2')?.terminee).toBeTruthy();
});
