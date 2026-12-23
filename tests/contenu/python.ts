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
  let outils: ReturnType<typeof py.toPy> | undefined;
  return {
    charger: async (noms: readonly string[]) => {
      await py.loadPackage([...noms], { messageCallback: () => {} });
      noms.forEach((n) => module.get('preparer')(n));
    },
    executer: (code: string, tests: object[] = [], fichiers: Record<string, string> = {}): Resultat =>
      JSON.parse(lancer(code, JSON.stringify(tests), () => {}, JSON.stringify(fichiers))),
    /** Évalue une vérification, avec les outils de calculs.py (demande numpy). */
    evaluer: (expression: string): unknown => {
      if (!outils) {
        outils = py.toPy({ __name__: 'calculs' });
        py.runPython(readFileSync(path.join(import.meta.dirname, 'calculs.py'), 'utf8'), { globals: outils });
      }
      return py.runPython(`est_vrai(${expression})`, { globals: outils });
    },
    calculer: (code: string): string => py.runPython(code, { globals: py.toPy({}) }) as string,
    elements: (code: string): string[] => JSON.parse(controle.get('elements')(code)),
  };
}
