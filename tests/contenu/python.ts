// Démarre le même Pyodide que l'app, avec le même harnais, mais dans Node.js.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loadPyodide } from 'pyodide';

const RACINE = path.resolve(import.meta.dirname, '../..');

export interface Resultat {
  sortie: string;
  coupee: boolean;
  erreur: { type: string; message: string; ligne: number | null; original: string } | null;
  images: string[];
  fichiers: { nom: string; contenu: string }[];
  tests: boolean[];
}

export async function demarrer() {
  const { version } = JSON.parse(readFileSync(path.join(RACINE, 'node_modules/pyodide/package.json'), 'utf8'));
  const dossier = path.join(RACINE, `public/pyodide/v${version}/`);
  const py = await loadPyodide({ indexURL: dossier, packageCacheDir: dossier });
  const module = py.toPy({ __name__: 'harnais' });
  py.runPython(readFileSync(path.join(RACINE, 'src/python/harnais.py'), 'utf8'), { globals: module });
  const lancer = module.get('executer');
  const controle = py.toPy({ __name__: 'controle' });
  py.runPython(readFileSync(path.join(import.meta.dirname, 'elements.py'), 'utf8'), { globals: controle });
  return {
    charger: async (noms: readonly string[]) => {
      await py.loadPackage([...noms], { messageCallback: () => {} });
      noms.forEach((n) => module.get('preparer')(n));
    },
    executer: (code: string, tests: object[] = [], fichiers: Record<string, string> = {}): Resultat =>
      JSON.parse(lancer(code, JSON.stringify(tests), () => {}, JSON.stringify(fichiers))),
    evaluer: (expression: string): unknown => py.runPython(expression, { globals: py.toPy({}) }),
    elements: (code: string): string[] => JSON.parse(controle.get('elements')(code)),
  };
}
