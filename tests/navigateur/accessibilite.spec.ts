import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { allerA, executer, sortie } from './outils.ts';

for (const theme of ['light', 'dark'] as const) {
  test(`contrastes et structure, thème ${theme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    const verifier = async (ou: string) => {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')}`), ou).toEqual([]);
    };
    await page.goto('#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await verifier('accueil');
    await page.goto('#/lecon/1-01');
    await executer(page);
    await expect(sortie(page)).toContainText('360.0');
    await verifier('leçon');
    await allerA(page, 'Exercice 1 sur 3');
    await executer(page);
    await expect(page.getByRole('heading', { name: 'Pas encore' })).toBeVisible();
    await verifier('exercice');
    await page.goto('#/fiche/m1');
    await allerA(page, 'La formule');
    await page.getByRole('button', { name: /nombre/i }).first().click();
    await verifier('fiche');
    await page.goto('#/reglages');
    await verifier('réglages');
  });
}
