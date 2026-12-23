/// <reference lib="webworker" />
// Atelier Python : charge Pyodide et exécute le code à part, pour ne jamais figer l'écran.
import type { PyodideInterface } from 'pyodide';
import harnais from './harnais.py?raw';
import type { Bibliotheque, Demande, Reponse } from './messages.ts';

const envoyer = (r: Reponse) => self.postMessage(r);
const dossier = new URL(`${import.meta.env.BASE_URL}pyodide/v${__VERSION_PYODIDE__}/`, self.location.origin).href;

const chargees = new Set<Bibliotheque>();

type Executer = (code: string, tests: string, emettre: (texte: string) => void, fichiers: string) => string;

async function demarrer(): Promise<{ py: PyodideInterface; executer: Executer; preparer: (b: Bibliotheque) => void }> {
  const { loadPyodide } = (await import(/* @vite-ignore */ `${dossier}pyodide.mjs`)) as typeof import('pyodide');
  const py = await loadPyodide({ indexURL: dossier });
  const espace = py.toPy({ __name__: 'harnais' });
  py.runPython(harnais, { globals: espace });
  return { py, executer: espace.get('executer'), preparer: espace.get('preparer') };
}

const atelier = demarrer();
atelier.then(
  ({ py }) => envoyer({ type: 'pret', version: py.runPython('import sys; sys.version.split()[0]') }),
  (e: unknown) => envoyer({ type: 'echec', message: String(e) }),
);

self.onmessage = async ({ data }: MessageEvent<Demande>) => {
  const { id, code, tests, bibliotheques, fichiers } = data;
  try {
    const { py, executer, preparer } = await atelier;
    for (const b of bibliotheques) {
      if (chargees.has(b)) continue;
      envoyer({ type: 'chargement', id, bibliotheque: b });
      try {
        await py.loadPackage(b, { messageCallback: () => {} });
        // Importer d'avance : ce temps ne compte pas dans les 10 secondes.
        preparer(b);
      } catch (e) {
        return envoyer({ type: 'echec', message: String(e), bibliotheque: b });
      }
      chargees.add(b);
    }
    envoyer({ type: 'debut', id });
    const debut = performance.now();
    const resultat = JSON.parse(
      executer(code, JSON.stringify(tests), (texte) => envoyer({ type: 'sortie', id, texte }), JSON.stringify(fichiers)),
    );
    const memoire = (py as unknown as { _module: { HEAPU8: Uint8Array } })._module.HEAPU8.length;
    envoyer({ type: 'fin', id, resultat, memoireMo: memoire / 2 ** 20, dureeMs: performance.now() - debut });
  } catch (e) {
    envoyer({ type: 'echec', message: String(e) });
  }
};
