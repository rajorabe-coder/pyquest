// Copie Pyodide et les bibliothèques Python utiles dans public/pyodide/v<version>/.
// Chaque fichier est contrôlé avec l'empreinte SHA-256 publiée par Pyodide.
// Sources essayées, dans l'ordre : cache local, dossier PYODIDE_SOURCE, jsDelivr.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const RACINE = path.resolve(import.meta.dirname, '..');
const NOYAU = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
// Ordre d'apparition dans le parcours : un fichier commun appartient au premier groupe qui l'utilise.
const BIBLIOTHEQUES = ['numpy', 'pandas', 'matplotlib', 'scikit-learn'];

const paquetNpm = path.join(RACINE, 'node_modules/pyodide');
const { version } = JSON.parse(await readFile(path.join(paquetNpm, 'package.json'), 'utf8'));
const verrou = JSON.parse(await readFile(path.join(paquetNpm, 'pyodide-lock.json'), 'utf8'));
const cache = path.join(RACINE, '.cache-pyodide', version);
const parent = path.join(RACINE, 'public/pyodide');
const sortie = path.join(parent, `v${version}`);

const empreinte = (octets) => createHash('sha256').update(octets).digest('hex');
const normaliser = (nom) => nom.toLowerCase().replaceAll('_', '-');

function dependances(nom, vus = new Set()) {
  if (vus.has(nom)) return vus;
  vus.add(nom);
  for (const d of verrou.packages[nom].depends) dependances(normaliser(d), vus);
  return vus;
}

async function obtenir({ file_name: fichier, sha256 }) {
  const local = path.join(cache, fichier);
  const candidats = [local];
  if (process.env.PYODIDE_SOURCE) candidats.push(path.join(process.env.PYODIDE_SOURCE, fichier));
  for (const c of candidats) {
    if (!existsSync(c)) continue;
    const octets = await readFile(c);
    if (empreinte(octets) === sha256) {
      if (c !== local) await writeFile(local, octets);
      return local;
    }
  }
  const url = `https://cdn.jsdelivr.net/pyodide/v${version}/full/${fichier}`;
  console.log(`  téléchargement de ${fichier}`);
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`Téléchargement impossible (${reponse.status}) : ${url}`);
  const octets = Buffer.from(await reponse.arrayBuffer());
  if (empreinte(octets) !== sha256) throw new Error(`Empreinte incorrecte, fichier refusé : ${fichier}`);
  await writeFile(local, octets);
  return local;
}

await mkdir(cache, { recursive: true });
await mkdir(sortie, { recursive: true });
for (const ancien of await readdir(parent)) {
  if (ancien !== `v${version}`) await rm(path.join(parent, ancien), { recursive: true });
}

const taille = async (nom) => ({ fichier: nom, octets: (await stat(path.join(sortie, nom))).size });
const groupes = { python: [] };
for (const nom of NOYAU) {
  await copyFile(path.join(paquetNpm, nom), path.join(sortie, nom));
  groupes.python.push(await taille(nom));
}
const dejaPris = new Set();
for (const bibliotheque of BIBLIOTHEQUES) {
  groupes[bibliotheque] = [];
  for (const nom of dependances(bibliotheque)) {
    if (dejaPris.has(nom)) continue;
    dejaPris.add(nom);
    const paquet = verrou.packages[nom];
    await copyFile(await obtenir(paquet), path.join(sortie, paquet.file_name));
    groupes[bibliotheque].push(await taille(paquet.file_name));
  }
}
await writeFile(path.join(sortie, 'manifeste.json'), JSON.stringify({ version, groupes }, null, 1));
const total = Object.values(groupes).flat().reduce((s, f) => s + f.octets, 0);
console.log(`Pyodide ${version} prêt : ${(total / 1e6).toFixed(1)} Mo dans public/pyodide/`);
