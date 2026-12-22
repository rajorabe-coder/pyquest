import { expect, test } from '@playwright/test';
import { allerA, ecrire, editeur, estMobile, sortie } from './outils.ts';

test.beforeEach(({ page }) => test.skip(!estMobile(page), 'format iPhone seulement'));

test('la barre de signes écrit dans l’éditeur et lance le code', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await expect(page.getByRole('toolbar')).toHaveCount(0);
  await ecrire(page, '');
  await editeur(page).tap();
  const barre = page.getByRole('toolbar', { name: 'Signes Python' });
  await expect(barre).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeHidden();

  await page.keyboard.type('print');
  await barre.getByRole('button', { name: '(', exact: true }).tap();
  await page.keyboard.type('6*7');
  await expect(editeur(page)).toHaveText('print(6*7)');
  await expect(editeur(page)).toBeFocused();
  await barre.getByRole('button', { name: 'Exécuter' }).tap();
  await expect(sortie(page)).toHaveText('42\n');
  await expect(barre).toHaveCount(0);
});

test('l’éditeur est réglé pour le clavier de l’iPhone', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  const e = editeur(page);
  await expect(e).toHaveAttribute('autocapitalize', 'off');
  await expect(e).toHaveAttribute('autocorrect', 'off');
  await expect(e).toHaveAttribute('spellcheck', 'false');
  // Sous 16 px, Safari zoome quand on touche une zone de saisie.
  expect(await e.evaluate((n) => parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(16);
  await ecrire(page, 'nom = “ciment”');
  await expect(e).toHaveText('nom = "ciment"');
});

test('les zones à toucher font au moins 44 points de haut', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await allerA(page, 'Prédire');
  const trop = await page.locator('button:visible, a:visible').evaluateAll((l) =>
    l.map((n) => ({ texte: n.textContent, h: n.getBoundingClientRect().height })).filter((n) => n.h > 0 && n.h < 43.5),
  );
  expect(trop).toEqual([]);
});

test('le bouton sous l’éditeur répond du premier coup, clavier ouvert', async ({ page }) => {
  await page.goto('#/fiche/m1');
  await allerA(page, 'Exercice 3 sur 3');
  await ecrire(page, 'print("ok")');
  await expect(page.getByRole('toolbar')).toBeVisible();
  await page.getByRole('button', { name: 'Exécuter et vérifier' }).click();
  await expect(sortie(page)).toHaveText('ok\n');
});

test('Safari invite à installer l’app avant de commencer', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)' }));
  await page.goto('#/');
  await expect(page.getByText('Installe d’abord l’app.')).toBeVisible();
});

test('une longue ligne de code passe à la suite sous son décalage', async ({ page }) => {
  await page.goto('#/lecon/1-01');
  await ecrire(page, 'def f():\n    resultat = "un texte vraiment trop long pour cet écran"');
  const { debut, suite } = await editeur(page).locator('.cm-line').last().evaluate((ligne) => {
    const zone = document.createRange();
    zone.selectNodeContents(ligne);
    const rangs = [...zone.getClientRects()].filter((r) => r.width > 0);
    const haut = Math.min(...rangs.map((r) => r.top));
    const gauche = (l: DOMRect[]) => Math.min(...l.map((r) => r.left));
    return { debut: gauche(rangs.filter((r) => r.top < haut + 5)), suite: gauche(rangs.filter((r) => r.top > haut + 5)) };
  });
  expect(suite).toBeGreaterThan(debut + 30);
});
