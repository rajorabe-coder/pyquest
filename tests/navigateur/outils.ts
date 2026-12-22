import { expect, type Page } from '@playwright/test';
import { fiches, lecons } from '../contenu/lire.ts';

export const lecon = lecons.find((l) => l.lecon.id === '1-01')!.lecon;
export const fiche = fiches.find((f) => f.fiche.id === 'm1')!.fiche;

export const estMobile = (page: Page) => page.viewportSize()!.width < 500;

/** L'éditeur modifiable de la page (les blocs « à lire » ne sont pas modifiables). */
export const editeur = (page: Page) => page.locator('.atelier .cm-content');

/** Remplace tout le code de l'éditeur, comme « tout sélectionner » puis coller. */
export async function ecrire(page: Page, code: string) {
  const e = editeur(page);
  await e.focus();
  await e.selectText();
  // L'éditeur apprend la sélection un instant plus tard.
  await page.waitForTimeout(100);
  if (code) await page.keyboard.insertText(code.trimEnd());
  else await page.keyboard.press('Backspace');
  const attendu = code.trimEnd().replace(/[“”]/g, '"');
  await expect.poll(async () => (await e.locator('.cm-line').allInnerTexts()).map((l) => l.replace(/\n$/, '')).join('\n')).toBe(attendu);
}

export const executer = (page: Page) => page.locator('.commandes').getByRole('button', { name: /^Exécuter/ }).click();
export const sortie = (page: Page) => page.locator('.resultat .sortie');
export const suivant = (page: Page) => page.getByRole('button', { name: /^(Continuer|Passer pour l’instant)$/ }).click();
export const allerA = (page: Page, nom: string) => page.getByRole('navigation', { name: 'Pages de la leçon' }).getByRole('button', { name: nom }).click();

/** Aucune page ne doit défiler de gauche à droite. */
export async function sansDebordement(page: Page) {
  const largeurs = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(largeurs[0], 'la page déborde en largeur').toBeLessThanOrEqual(largeurs[1]!);
}
