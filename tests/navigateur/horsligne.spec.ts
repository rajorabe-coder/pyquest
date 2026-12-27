import { expect, test } from '@playwright/test';
import { createReadStream, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { ecrire, executer, ouvrirFiche, ouvrirLecon, sortie } from './outils.ts';

const DIST = path.resolve(import.meta.dirname, '../../dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
};

/** Un petit serveur à nous, comme GitHub Pages. L'éteindre coupe vraiment le réseau de l'app. */
async function demarrer(): Promise<{ adresse: string; serveur: Server }> {
  const serveur = createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url!, 'http://x').pathname).replace(/^\/pyquest\/$/, '/pyquest/index.html');
    const fichier = path.join(DIST, chemin.replace(/^\/pyquest\//, ''));
    if (!fichier.startsWith(DIST) || !statSync(fichier, { throwIfNoEntry: false })?.isFile()) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(fichier)] ?? 'application/octet-stream' });
    createReadStream(fichier).pipe(res);
  });
  await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
  return { serveur, adresse: `http://127.0.0.1:${(serveur.address() as AddressInfo).port}/pyquest/` };
}

test('sans réseau, la leçon, Python et les formules marchent encore', async ({ page, context }) => {
  const { adresse, serveur } = await demarrer();
  await ouvrirLecon(page, '1-01', adresse);
  await executer(page);
  await expect(sortie(page)).toContainText('360.0');
  await ouvrirLecon(page, '2-04', adresse);
  await executer(page);
  await expect(sortie(page)).toContainText('Taille : (2, 4)');
  await ouvrirLecon(page, '4-02', adresse);
  await executer(page);
  await expect(sortie(page)).toContainText('MAE sur le test', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.close();

  serveur.closeAllConnections();
  await new Promise((ok) => serveur.close(ok));

  const coupee = await context.newPage();
  await ouvrirLecon(coupee, '1-01', adresse);
  await ecrire(coupee, 'print(2 ** 10)');
  await executer(coupee);
  await expect(sortie(coupee)).toHaveText('1024\n');

  // pandas et scikit-learn ont servi une fois : ils sont gardés. matplotlib n'a jamais été téléchargé : l'app le dit et explique quoi faire.
  await ouvrirLecon(coupee, '2-04', adresse);
  await executer(coupee);
  await expect(sortie(coupee)).toContainText('Taille : (2, 4)');
  await ouvrirLecon(coupee, '4-02', adresse);
  await executer(coupee);
  await expect(sortie(coupee)).toContainText('MAE sur le test', { timeout: 60_000 });
  await ouvrirLecon(coupee, '2-11', adresse);
  await executer(coupee);
  await expect(coupee.getByText('matplotlib n’est pas encore sur cet appareil')).toBeVisible();

  // La fiche n'a jamais été ouverte : elle et ses polices viennent de l'appareil.
  await ouvrirFiche(coupee, 'm1', adresse);
  await coupee.getByRole('button', { name: 'La formule' }).click();
  await expect(coupee.locator('.carte-formule .katex').first()).toBeVisible();
  const police = await coupee.evaluate(async () => (await document.fonts.load('16px KaTeX_Main')).length);
  expect(police).toBeGreaterThan(0);

  // Le formulaire entier se cherche sans réseau.
  await coupee.goto(`${adresse}#/formules`);
  await coupee.getByLabel('Chercher une formule ou un symbole').fill('gradient');
  await expect(coupee.locator('.carte-formule').first()).toContainText('Dérivées partielles et gradient');
});
