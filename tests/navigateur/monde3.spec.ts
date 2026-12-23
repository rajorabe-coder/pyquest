// Monde 3 : fiches de maths, graphiques à curseurs, formulaire, positionnement en maths et projet boss.
import { expect, test, type Page } from '@playwright/test';
import { choisirQuestions } from '../../src/progression/positionnement.ts';
import { fiches, lesBoss, parcours } from '../contenu/lire.ts';
import { allerA, ecrire, executer, lireAppareil, sansDebordement, semer, terminee } from './outils.ts';

/** Une formule trop large rétrécit. Rend celles qui restent coupées à droite. */
const formulesCoupees = (page: Page) =>
  page.evaluate(async () => {
    const coupees = () =>
      [...document.querySelectorAll<HTMLElement>('.formule.bloc')]
        .filter((f) => f.scrollWidth > f.clientWidth + 1)
        .map((f) => `${f.scrollWidth} > ${f.clientWidth}, échelle ${f.style.getPropertyValue('--echelle')} : ${f.querySelector('annotation')?.textContent}`);
    // Les lettres des formules peuvent arriver un instant plus tard : on ne garde que ce qui reste coupé.
    for (let essai = 0; essai < 10 && coupees().length; essai++) await new Promise((ok) => setTimeout(ok, 200));
    return coupees();
  });

const reponse = (page: Page, texte: string) => page.locator('.option').filter({ has: page.getByText(texte, { exact: true }) });

test('toutes les pages de toutes les fiches tiennent dans l’écran', async ({ page }) => {
  test.setTimeout(180_000);
  const coupees: string[] = [];
  for (const { fiche } of fiches) {
    await page.goto(`#/fiche/${fiche.id}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const pages = page.getByRole('navigation', { name: 'Pages de la leçon' }).getByRole('button');
    for (let i = 0; i < (await pages.count()); i++) {
      await pages.nth(i).click();
      const tout = page.getByRole('button', { name: 'Tout afficher' });
      while (await tout.count()) await tout.first().click();
      for (const plus of await page.locator('.approfondir > summary').all()) await plus.click();
      coupees.push(...(await formulesCoupees(page)).map((f) => `${fiche.id}, page ${i + 1}, ${f}`));
      await sansDebordement(page);
    }
  }
  expect(coupees, 'à écrire sur deux lignes avec \\begin{aligned}').toEqual([]);
});

test('chaque curseur change le dessin, d’un bout à l’autre', async ({ page }) => {
  test.setTimeout(120_000);
  for (const { fiche } of fiches.filter((f) => f.fiche.graphique && f.fiche.graphique.type !== 'somme')) {
    await page.goto(`#/fiche/${fiche.id}`);
    await allerA(page, 'Manipuler');
    const planche = page.locator('.planche');
    await expect(planche).toBeVisible();
    for (const curseur of await planche.getByRole('slider').all()) {
      const bornes = await curseur.evaluate((e: HTMLInputElement) => [e.min, e.max]);
      const vues = new Set<string>();
      for (const borne of bornes) {
        await curseur.fill(borne);
        await expect(curseur).toHaveValue(borne);
        const html = await planche.innerHTML();
        expect(html, `${fiche.id}, curseur à ${borne}`).not.toMatch(/NaN|Infinity|undefined/);
        vues.add(html);
        expect(await formulesCoupees(page), `${fiche.id}, curseur à ${borne}`).toEqual([]);
      }
      expect(vues.size, `${fiche.id} : le curseur ne change rien`).toBe(2);
    }
    for (const bouton of await planche.locator('.segments button').all()) {
      await bouton.click();
      await expect(bouton).toHaveAttribute('aria-pressed', 'true');
    }
    await sansDebordement(page);
  }
});

test('le formulaire se consulte et se cherche sans accents', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Formules' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Formules et symboles');
  await expect(page.locator('.carte-formule')).toHaveCount(fiches.reduce((n, f) => n + f.fiche.formules.length, 0));
  await sansDebordement(page);

  const recherche = page.getByLabel('Chercher une formule ou un symbole');
  await recherche.fill('ECART TYPE');
  await expect(page.locator('.carte-formule h2').first()).toHaveText('Écart-type');
  await page.getByRole('button', { name: /symboles?$/ }).click();
  await expect(page.locator('.carte-symbole').first()).toContainText('Écart-type');
  await recherche.fill('zzz');
  await expect(page.getByText('Rien ici pour « zzz ».')).toBeVisible();

  // Aller voir la fiche, puis revenir : la recherche est gardée.
  await recherche.fill('bayes');
  await page.getByRole('button', { name: /formules?$/ }).click();
  await page.locator('.carte-formule').first().getByRole('link', { name: 'Probabilité conditionnelle et Bayes' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Probabilité conditionnelle et Bayes');
  await page.goBack();
  await expect(recherche).toHaveValue('bayes');
});

test('après le Monde 2, l’app propose le Monde 3 et le test de maths', async ({ page }) => {
  const faites = parcours.mondes.slice(0, 2).flatMap((m) => m.etapes.map((e) => terminee(e.id, 1)));
  await semer(page, faites);
  await page.goto('#/');
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Indices, somme et produit');
  await expect(page.getByText('Tu connais déjà une partie de ces maths ?')).toBeVisible();
  expect((await lireAppareil(page, 'etapes')).length).toBe(faites.length);

  await page.getByRole('link', { name: 'Passe le test de positionnement' }).click();
  await expect(page.getByText('Tu as déjà terminé toutes les étapes écrites.')).toBeVisible();
  await page.getByRole('button', { name: 'Commencer le test : Mathématiques' }).click();
  for (const id of ['m1', 'm2'])
    for (const q of choisirQuestions(fiches.find((f) => f.fiche.id === id)!.fiche.revision)) {
      // Les réponses arrivent dans un ordre différent à chaque fois : on les reconnaît à leur texte.
      await reponse(page, q.choix[q.bonne]!).click();
      await expect(page.locator('.verdict')).toHaveText('Juste.');
      await sansDebordement(page);
      await page.getByRole('button', { name: 'Continuer' }).click();
    }
  await page.getByRole('button', { name: 'Arrêter le test' }).click();
  await expect(page.locator('main li')).toHaveText(['Indices, somme et produit', 'Fonctions, log et exponentielle']);
  await page.getByRole('link', { name: 'Marquer comme terminées' }).click();
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Vecteurs et normes');
});

test('le stock de sécurité se calcule du début à la fin', async ({ page }) => {
  test.setTimeout(180_000);
  const { boss } = lesBoss.find((b) => b.boss.id === 'boss-3')!;
  await page.goto('#/boss/boss-3');
  await expect(page.locator('.fichier')).toHaveCount(1);
  await sansDebordement(page);
  for (const [i, exercice] of boss.exercices.entries()) {
    await allerA(page, `Étape ${i + 1} sur ${boss.exercices.length}`);
    expect(await formulesCoupees(page), exercice.id).toEqual([]);
    await ecrire(page, exercice.solution);
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Réussi' })).toBeVisible();
    await sansDebordement(page);
  }
  await page.getByRole('button', { name: 'Continuer' }).click();
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect(page.locator('.plaque.confirme')).toContainText('Gardien du stock');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === 'boss-3')?.terminee).toBeTruthy();
});
