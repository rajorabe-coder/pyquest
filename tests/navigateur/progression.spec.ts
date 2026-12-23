import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { etapeVide } from '../../src/progression/regles.ts';
import { parcours } from '../contenu/lire.ts';
import { allerA, ilYA, lireAppareil, sansDebordement, semer, terminee, trouverLecon } from './outils.ts';

const menu = (page: Page, nom: string) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: nom });

test('la progression de l’étape 1 survit à la mise à jour', async ({ page }) => {
  // Exactement ce qu'enregistrait la première version : pas de date de modification, pas de tiroir « reponses ».
  const ancienne = [
    {
      id: '1-01',
      position: 0,
      terminee: ilYA(1),
      exercices: { tuiles: { reussi: ilYA(1), indices: 1, solutionVue: false } },
      brouillons: { tuiles: 'valeur = 1  # mon brouillon' },
    },
    { id: 'm1', position: 3, terminee: null, exercices: {}, brouillons: {} },
  ];
  await semer(page, ancienne, [], 1);
  await page.goto('#/');
  await expect(page.getByText('Niveau 1, Apprenti')).toBeVisible();
  await expect(page.getByText('28 XP')).toBeVisible();
  await expect(page.getByRole('link', { name: /Reprendre/ })).toContainText('Indices, somme et produit');
  await page.goto('#/lecon/1-01');
  await allerA(page, 'Exercice 1 sur 3');
  await expect(page.locator('.atelier .cm-content')).toContainText('# mon brouillon');
  // La nouvelle version écrit à côté des anciennes données, sans les perdre.
  await page.getByRole('button', { name: 'Passer pour l’instant' }).or(page.getByRole('button', { name: 'Continuer' })).click();
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === '1-01')).toMatchObject({ position: 3, brouillons: ancienne[0]!.brouillons });
  expect((await lireAppareil(page, 'etapes')).find((e) => e.id === 'm1')).toEqual(ancienne[1]);
});

test('après le Monde 1, l’app propose le Monde 2 sans rien perdre', async ({ page }) => {
  const monde1 = parcours.mondes[0]!.etapes.map((e) => terminee(e.id, 1));
  await semer(page, monde1);
  await page.goto('#/');
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Tableaux numpy');
  await expect(page.getByRole('img', { name: `${monde1.length} étapes terminées sur ${monde1.length}` })).toBeVisible();
  expect((await lireAppareil(page, 'etapes')).length).toBe(monde1.length);
});

test('une révision se fait, se note et se programme', async ({ page }) => {
  await semer(page, [terminee('1-04', 7), terminee('1-05', 1)]);
  await page.goto('#/');
  await expect(menu(page, 'Réviser')).toContainText('1');
  await page.getByRole('link', { name: /1 notion à revoir/ }).click();
  await expect(page.getByText('dans 6 jours')).toBeVisible();
  await page.getByRole('button', { name: 'Commencer' }).click();
  const question = trouverLecon('1-04').revision[0]!;
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Boucles');
  await page.getByRole('button', { name: question.choix[question.bonne]!, exact: true }).click();
  await expect(page.locator('.verdict')).toContainText('Juste, +5 XP. Prochaine révision : dans 21 jours');
  await page.getByRole('button', { name: 'Lancer ce code' }).click();
  await expect(page.locator('.resultat .sortie')).toHaveText(`${question.choix[question.bonne]}\n`);
  await sansDebordement(page);
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByRole('heading', { name: 'Séance terminée' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuer' }).click();
  await expect(page.getByText('Rien à revoir aujourd’hui')).toBeVisible();
  await menu(page, 'Progrès').click();
  await expect(page.getByRole('img', { name: /^Python : 1 acquise, 1 apprise/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Mathématiques : 0 acquise/ })).toBeVisible();
  await sansDebordement(page);
});

test('une erreur en révision revient demain, sans rien enlever', async ({ page }) => {
  await semer(page, [terminee('1-04', 7)]);
  await page.goto('#/revision');
  await page.getByRole('button', { name: 'Commencer' }).click();
  const question = trouverLecon('1-04').revision[0]!;
  await page.getByRole('button', { name: question.choix[question.bonne === 0 ? 1 : 0]!, exact: true }).click();
  await expect(page.locator('.verdict')).toContainText('Pas cette fois, +2 XP. Prochaine révision : demain.');
  await expect(page.locator('.option.ok')).toContainText(question.choix[question.bonne]!);
  await expect(page.getByRole('link', { name: 'Relire « Boucles »' })).toBeVisible();
  await expect.poll(async () => (await lireAppareil(page, 'reponses')).map((r) => [r.notion, r.juste])).toEqual([['boucles', false]]);
});

test('passer des exercices ne bloque rien, mais programme une révision dès demain', async ({ page }) => {
  await page.goto('#/lecon/1-05');
  await allerA(page, 'Retenir');
  await page.getByRole('link', { name: 'Terminer' }).click();
  await expect(page.locator('.bilan')).toContainText('Il reste 3 exercices à réussir');
  await expect(page.getByText('Prochaine révision : demain.')).toBeVisible();
});

test('le test de positionnement valide ce qui est su, et s’arrête au bon endroit', async ({ page }) => {
  await semer(page, [terminee('1-01', 3)]);
  await page.goto('#/positionnement');
  await expect(page.getByText('Ce test arrivera avec les fiches du monde 3.')).toBeVisible();
  await page.getByRole('button', { name: 'Commencer le test : Python' }).click();
  const { revision } = trouverLecon('1-02');
  for (const q of [revision[0]!, revision.findLast((x) => x.notion !== revision[0]!.notion)!]) {
    await page.locator('.option', { hasText: q.choix[q.bonne]! }).filter({ has: page.getByText(q.choix[q.bonne]!, { exact: true }) }).click();
    await expect(page.locator('.verdict')).toHaveText('Juste.');
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Je ne sais pas' }).click();
    await page.getByRole('button', { name: 'Continuer' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Résultat du test' })).toBeVisible();
  await expect(page.locator('main li')).toHaveText(['Types et textes']);
  await page.getByRole('link', { name: 'Marquer comme terminées' }).click();
  await expect(page.getByRole('link', { name: /Commencer/ })).toContainText('Conditions');
  await expect.poll(async () => (await lireAppareil(page, 'etapes')).find((e) => e.id === '1-02')).toMatchObject({ parTest: true });
});

test('la progression s’exporte et se réunit sur un autre appareil', async ({ page, browser }, infos) => {
  // Sans menu Partager, l'export est un téléchargement.
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: undefined, configurable: true }));
  await semer(page, [terminee('1-01', 5), terminee('1-02', 4), { ...etapeVide('1-03'), position: 2 }]);
  await page.goto('#/reglages');
  await expect(page.getByText('Tu n’as encore rien exporté.')).toBeVisible();
  const attente = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter ma progression' }).click();
  const telechargement = await attente;
  expect(telechargement.suggestedFilename()).toMatch(/^pyquest-progression-\d{4}-\d\d-\d\d\.json$/);
  const chemin = infos.outputPath('progression.json');
  await telechargement.saveAs(chemin);
  const contenu = readFileSync(chemin);
  expect(JSON.parse(contenu.toString()).etapes).toHaveLength(3);
  await expect(page.getByText('Dernier export :')).toBeVisible();

  // Le second appareil a sa propre avance : rien ne se perd.
  const autre = await (await browser.newContext({ ...infos.project.use })).newPage();
  await semer(autre, [terminee('1-04', 1)]);
  await autre.goto('#/reglages');
  await autre.getByLabel('Fichier de progression').setInputFiles({ name: 'photo.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(autre.getByText('Ce fichier ne vient pas de PyQuest.')).toBeVisible();
  await autre.getByLabel('Fichier de progression').setInputFiles({ name: telechargement.suggestedFilename(), mimeType: 'application/json', buffer: contenu });
  await expect(autre.getByText('Après la fusion : 3 étapes terminées, 90 XP.')).toBeVisible();
  await sansDebordement(autre);
  await autre.getByRole('button', { name: 'Réunir les deux' }).click();
  await expect(autre.getByText('Progression importée.')).toBeVisible();
  await autre.reload();
  await menu(autre, 'Parcours').click();
  await expect(autre.getByRole('img', { name: '3 étapes terminées sur 15' })).toBeVisible();
  await autre.context().close();
});

test('sur un écran tactile, l’export passe par le menu Partager', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(Navigator.prototype, 'share', {
      configurable: true,
      value: async (d: ShareData) => void (document.title = `${d.files![0]!.name} ${JSON.parse(await d.files![0]!.text()).etapes.length}`),
    });
  });
  await semer(page, [terminee('1-01', 5)]);
  await page.goto('#/reglages');
  test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)), 'écran tactile seulement');
  await page.getByRole('button', { name: 'Exporter ma progression' }).click();
  await expect(page).toHaveTitle(/^pyquest-progression-.+\.json 1$/);
});

test('l’app dit que chaque appareil garde sa propre progression', async ({ page }) => {
  await page.goto('#/');
  await page.getByRole('link', { name: 'Copie-la ici depuis les réglages' }).click();
  await expect(page.getByRole('heading', { name: 'Passer d’un appareil à l’autre' })).toBeVisible();
  await expect(page.getByText('Chaque appareil garde sa propre progression.')).toBeVisible();
  await semer(page, [terminee('1-01', 1)]);
  await page.goto('#/');
  await expect(page.getByText('Ta progression est enregistrée sur cet appareil seulement.')).toBeVisible();
  await expect(page.getByText('Tu as déjà commencé sur un autre appareil ?')).toHaveCount(0);
});

test('effacer demande une confirmation', async ({ page }) => {
  await semer(page, [terminee('1-01', 5)]);
  await page.goto('#/reglages');
  await page.getByRole('button', { name: 'Effacer ma progression' }).click();
  await page.getByRole('button', { name: 'Non, garder' }).click();
  await page.getByRole('button', { name: 'Effacer ma progression' }).click();
  await page.getByRole('button', { name: 'Oui, effacer' }).click();
  await expect(page.getByText('Progression effacée.')).toBeVisible();
  expect(await lireAppareil(page, 'etapes')).toEqual([]);
});
