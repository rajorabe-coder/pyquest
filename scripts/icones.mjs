// Fabrique les icônes PNG à partir de public/icone.svg. À relancer seulement si le dessin change.
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const svg = await readFile('public/icone.svg', 'utf8');
const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM_LOCAL });
for (const [nom, cote] of [['icone-180', 180], ['icone-192', 192], ['icone-512', 512], ['icone-masque-512', 512]]) {
  const page = await navigateur.newPage({ viewport: { width: cote, height: cote } });
  // Le fond couvre tout le carré et le dessin reste dans la zone sûre des icônes rondes.
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: `public/${nom}.png` });
  await page.close();
}
await navigateur.close();
