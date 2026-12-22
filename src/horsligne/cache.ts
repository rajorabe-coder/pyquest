// Garde Python et ses bibliothèques sur l'appareil, pour travailler sans réseau.
// Le service worker lit le même cache (voir vite.config.ts).
import type { Bibliotheque } from '../python/messages.ts';

export type Groupe = 'python' | Bibliotheque;
interface Manifeste {
  version: string;
  groupes: Record<Groupe, { fichier: string; octets: number }[]>;
}

const PREFIXE = 'pyquest-python-';
const NOM_CACHE = `${PREFIXE}${__VERSION_PYODIDE__}`;
const DOSSIER = `${import.meta.env.BASE_URL}pyodide/v${__VERSION_PYODIDE__}/`;

/** Une adresse contient déjà la version de Python : un fichier trouvé est toujours le bon. */
const OPTIONS: CacheQueryOptions = { ignoreVary: true };

let manifeste: Promise<Manifeste> | undefined;
export function lireManifeste() {
  manifeste ??= fetch(`${DOSSIER}manifeste.json`).then((r) => {
    if (!r.ok) throw new Error(`Manifeste Python introuvable (${r.status})`);
    return r.json() as Promise<Manifeste>;
  });
  manifeste.catch(() => (manifeste = undefined));
  return manifeste;
}

export async function poids(groupe: Groupe) {
  const { groupes } = await lireManifeste();
  return groupes[groupe].reduce((s, f) => s + f.octets, 0);
}

export async function estDisponible(groupe: Groupe) {
  if (!('caches' in globalThis)) return false;
  const [{ groupes }, cache] = await Promise.all([lireManifeste(), caches.open(NOM_CACHE)]);
  const trouves = await Promise.all(groupes[groupe].map((f) => cache.match(DOSSIER + f.fichier, OPTIONS)));
  return trouves.every(Boolean);
}

/** Télécharge un groupe s'il manque. `progres` reçoit une valeur entre 0 et 1. */
export async function telecharger(groupe: Groupe, progres: (part: number) => void = () => {}) {
  const { groupes } = await lireManifeste();
  const cache = await caches.open(NOM_CACHE);
  const total = groupes[groupe].reduce((s, f) => s + f.octets, 0);
  let fait = 0;
  for (const { fichier, octets } of groupes[groupe]) {
    const url = DOSSIER + fichier;
    if (!(await cache.match(url, OPTIONS))) {
      const reponse = await fetch(url);
      if (!reponse.ok) throw new Error(`Téléchargement impossible : ${fichier} (${reponse.status})`);
      await cache.put(url, reponse);
    }
    fait += octets;
    progres(fait / total);
  }
}

/** Supprime les versions de Python qui ne servent plus. */
export async function nettoyer() {
  for (const nom of await caches.keys()) {
    if (nom.startsWith(PREFIXE) && nom !== NOM_CACHE) await caches.delete(nom);
  }
}

/** Demande au navigateur de ne pas effacer les données de l'app. */
export async function demanderStockageDurable() {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || (await navigator.storage.persist());
}
