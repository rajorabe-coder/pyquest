import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { allerA, executer, ouvrirFiche, ouvrirLecon, semer, sortie, terminee } from './outils.ts';

for (const theme of ['light', 'dark'] as const) {
  test(`contrastes et structure, thème ${theme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: theme });
    const verifier = async (ou: string) => {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')}`), ou).toEqual([]);
    };
    await semer(page, [terminee('1-02', 9), terminee('1-03', 1)]);
    await page.goto('#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await verifier('accueil');
    await page.goto('#/monde/1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bases');
    await verifier('monde');
    await page.goto('#/progres');
    await expect(page.getByRole('heading', { name: 'Badges' })).toBeVisible();
    await verifier('progrès');
    await page.goto('#/bilan/1-02');
    await expect(page.locator('.bilan')).toBeVisible();
    await verifier('bilan');
    await page.goto('#/revision');
    await page.getByRole('button', { name: /^Commencer/ }).click();
    await page.locator('.option').first().click();
    await verifier('question de révision');
    await ouvrirLecon(page, '1-03');
    await allerA(page, 'Exercice 2 sur 3');
    await page.locator('.reserve button').first().click();
    await page.locator('.reserve button').nth(1).click();
    await verifier('lignes à remettre en ordre');
    await page.goto('#/boss/boss-1');
    await expect(page.getByText('mouvements.csv').first()).toBeVisible();
    await verifier('boss');
    await page.goto('#/positionnement');
    await verifier('positionnement');
    await ouvrirLecon(page, '1-01');
    await executer(page);
    await expect(sortie(page)).toContainText('360.0');
    await verifier('leçon');
    await allerA(page, 'Exercice 1 sur 3');
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Pas encore' })).toBeVisible();
    await verifier('exercice');
    await ouvrirLecon(page, '2-05');
    await executer(page);
    await expect(sortie(page)).toContainText('float64');
    await verifier('tableau pandas');
    await ouvrirLecon(page, '2-11');
    await executer(page);
    await expect(page.locator('.resultat img')).toHaveCount(2);
    await verifier('graphiques');
    await ouvrirFiche(page, 'm1');
    await allerA(page, 'La formule');
    await page.getByRole('button', { name: /nombre/i }).first().click();
    await verifier('fiche');
    for (const id of ['m4', 'm6', 'm9', 'm14', 'm16']) {
      await ouvrirFiche(page, id);
      await allerA(page, 'Manipuler');
      await expect(page.locator('.planche')).toBeVisible();
      await verifier(`graphique à curseurs de ${id}`);
    }
    await page.goto('#/formules');
    await expect(page.locator('.carte-formule').first()).toBeVisible();
    await verifier('formulaire');
    await page.getByRole('button', { name: /symboles$/ }).click();
    await expect(page.locator('.carte-symbole').first()).toBeVisible();
    await verifier('glossaire');
    await page.goto('#/reglages');
    await verifier('réglages');
  });
}
