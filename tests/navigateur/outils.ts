import { expect, type Page } from '@playwright/test';
import { etapeVide, type ProgressionEtape, type Reponse } from '../../src/progression/regles.ts';
import { typographie } from '../../src/composants/typographie.ts';
import { etapes, fiches, lecons } from '../contenu/lire.ts';

export const trouverLecon = (id: string) => lecons.find((l) => l.lecon.id === id)!.lecon;
export const lecon = trouverLecon('1-01');
export const fiche = fiches.find((f) => f.fiche.id === 'm1')!.fiche;

export const estMobile = (page: Page) => page.viewportSize()!.width < 500;

/** Ouvre une étape et attend son titre : sinon le test peut toucher un bouton de l'écran d'avant, encore visible. */
async function ouvrir(page: Page, adresse: string, id: string) {
  await page.goto(adresse + id);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(typographie(etapes.find((e) => e.id === id)!.titre));
}
export const ouvrirLecon = (page: Page, id: string, site = '') => ouvrir(page, `${site}#/lecon/`, id);
export const ouvrirFiche = (page: Page, id: string, site = '') => ouvrir(page, `${site}#/fiche/`, id);

/** L'éditeur modifiable de la page (les blocs « à lire » ne sont pas modifiables). */
export const editeur = (page: Page) => page.locator('.atelier .cm-content');

/** Remplace tout le code de l'éditeur, comme « tout sélectionner » puis coller. */
export async function ecrire(page: Page, code: string) {
  const e = editeur(page);
  await e.focus();
  // Un long programme n'est pas entièrement affiché : l'éditeur doit tout sélectionner lui-même.
  // Sur Mac et iPhone c'est Cmd, d'après ce que dit la page et non la machine qui lance le test.
  const cmd = await page.evaluate(() => /Mac/.test(navigator.platform) || /iPhone/.test(navigator.userAgent));
  await page.keyboard.press(cmd ? 'Meta+a' : 'Control+a');
  // L'éditeur apprend la sélection un instant plus tard.
  await page.waitForTimeout(100);
  if (code) await page.keyboard.insertText(code.trimEnd());
  else await page.keyboard.press('Backspace');
  const attendu = code.trimEnd().replace(/[“”]/g, '"');
  await expect
    .poll(async () => {
      const affiche = (await e.locator('.cm-line').allInnerTexts()).map((l) => l.replace(/\n$/, '')).join('\n');
      // « .cm-gap » : l'éditeur n'affiche qu'une partie d'un long programme.
      return (await e.locator('.cm-gap').count()) > 0 && attendu.includes(affiche) ? attendu : affiche;
    })
    .toBe(attendu);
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

const JOUR = 86_400_000;
export const ilYA = (jours: number) => new Date(Date.now() - jours * JOUR).toISOString();
/** Une étape terminée sans difficulté, il y a quelques jours. */
export function terminee(id: string, jours: number, plus: Partial<ProgressionEtape> = {}): ProgressionEtape {
  // Une seule heure pour tout : un exercice réussi une milliseconde après la fin compterait comme une difficulté.
  const le = ilYA(jours);
  return { ...etapeVide(id), terminee: le, exercices: { a: { reussi: le, indices: 0, solutionVue: false } }, ...plus };
}

/** Écrit une progression sur l'appareil avant d'ouvrir l'app, au format d'une version donnée. */
export async function semer(page: Page, etapes: object[], reponses: Reponse[] = [], version: 1 | 2 = 2) {
  await page.route('**/vide.html', (r) => r.fulfill({ contentType: 'text/html', body: '<title>vide</title>' }));
  await page.goto('vide.html');
  await page.evaluate(
    ({ etapes, reponses, version }) =>
      new Promise<void>((fin, non) => {
        const o = indexedDB.open('pyquest', version);
        o.onerror = () => non(o.error);
        o.onupgradeneeded = () => {
          o.result.createObjectStore('etapes', { keyPath: 'id' });
          o.result.createObjectStore('reglages');
          if (version > 1) o.result.createObjectStore('reponses', { keyPath: 'id' });
        };
        o.onsuccess = () => {
          const t = o.result.transaction([...o.result.objectStoreNames], 'readwrite');
          for (const e of etapes) t.objectStore('etapes').put(e);
          for (const r of reponses) t.objectStore('reponses').put(r);
          t.oncomplete = () => (o.result.close(), fin());
          t.onerror = () => non(t.error);
        };
      }),
    { etapes, reponses, version },
  );
}

/** Ce qui est réellement enregistré sur l'appareil. */
export const lireAppareil = (page: Page, tiroir: string) =>
  page.evaluate(
    (tiroir) =>
      new Promise<Record<string, unknown>[]>((fin, non) => {
        const o = indexedDB.open('pyquest');
        o.onerror = () => non(o.error);
        o.onsuccess = () => {
          const r = o.result.transaction(tiroir).objectStore(tiroir).getAll();
          r.onsuccess = () => (o.result.close(), fin(r.result));
        };
      }),
    tiroir,
  );
