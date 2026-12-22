// Progression gardée sur l'appareil, dans IndexedDB. Rien n'est envoyé ailleurs.
import { openDB, type DBSchema } from 'idb';
import type { Progression, ProgressionEtape, Reponse } from './regles.ts';

interface Base extends DBSchema {
  etapes: { key: string; value: ProgressionEtape };
  reponses: { key: string; value: Reponse };
  reglages: { key: string; value: string };
}

// Pour changer le format : augmenter VERSION et ajouter un cas, sans toucher aux précédents.
// Des progressions réelles existent à chaque version : ne jamais supprimer ni renommer un tiroir.
const VERSION = 2;
const base = openDB<Base>('pyquest', VERSION, {
  upgrade(db, ancienne) {
    if (ancienne < 1) {
      db.createObjectStore('etapes', { keyPath: 'id' });
      db.createObjectStore('reglages');
    }
    if (ancienne < 2) db.createObjectStore('reponses', { keyPath: 'id' });
  },
  // Un autre onglet ouvre une version plus récente de l'app : on lui laisse la place.
  blocking: () => location.reload(),
});

export async function lireTout(): Promise<Progression> {
  const lecture = (await base).transaction(['etapes', 'reponses']);
  const [etapes, reponses] = await Promise.all([
    lecture.objectStore('etapes').getAll(),
    lecture.objectStore('reponses').getAll(),
  ]);
  return { etapes: Object.fromEntries(etapes.map((e) => [e.id, e])), reponses };
}

/** Enregistre des étapes et des réponses d'un coup : tout passe, ou rien. */
export async function ecrire(etapes: ProgressionEtape[], reponses: Reponse[] = []) {
  const ecriture = (await base).transaction(['etapes', 'reponses'], 'readwrite');
  await Promise.all([
    ...etapes.map((e) => ecriture.objectStore('etapes').put(e)),
    ...reponses.map((r) => ecriture.objectStore('reponses').put(r)),
    ecriture.done,
  ]);
}

export const lireReglage = async (cle: string) => (await base).get('reglages', cle);
export const ecrireReglage = async (cle: string, valeur: string) => void (await (await base).put('reglages', valeur, cle));

export async function toutEffacer() {
  const db = await base;
  await Promise.all([db.clear('etapes'), db.clear('reponses'), db.clear('reglages')]);
}
