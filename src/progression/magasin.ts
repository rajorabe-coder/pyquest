// Progression partagée par tous les écrans : lue une fois, puis gardée à jour en mémoire et sur l'appareil.
import { useCallback, useSyncExternalStore } from 'react';
import { ecrire, lireTout, toutEffacer } from './base.ts';
import { etapeVide, type Progression, type ProgressionEtape, type Reponse } from './regles.ts';

let donnees: Progression | null = null;
let lecture: Promise<void> | null = null;
/** Compte les changements : une lecture commencée avant un changement est périmée. */
let version = 0;
const abonnes = new Set<() => void>();

function changer(nouvelles: Progression) {
  donnees = nouvelles;
  version++;
  for (const a of abonnes) a();
}

async function relire() {
  const avant = version;
  const lues = await lireTout();
  if (version === avant) changer(lues);
}

function abonner(f: () => void) {
  abonnes.add(f);
  lecture ??= relire();
  return () => void abonnes.delete(f);
}

// Au retour dans l'app, on relit : un autre onglet a pu avancer.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && donnees) void relire();
});

/** Toute la progression, ou null pendant la première lecture. */
export const useProgression = () => useSyncExternalStore(abonner, () => donnees);

export type Changement = (e: ProgressionEtape) => ProgressionEtape;

export function modifierEtapes(ids: string[], changement: Changement) {
  if (!donnees) return;
  const modifie = new Date().toISOString();
  const nouvelles = ids.map((id) => ({ ...changement(donnees!.etapes[id] ?? etapeVide(id)), modifie }));
  changer({ ...donnees, etapes: { ...donnees.etapes, ...Object.fromEntries(nouvelles.map((e) => [e.id, e])) } });
  void ecrire(nouvelles);
}

export function repondre(notion: string, juste: boolean) {
  if (!donnees) return;
  const le = new Date().toISOString();
  const reponse: Reponse = { id: `${notion}|${le}`, notion, le, juste };
  changer({ ...donnees, reponses: [...donnees.reponses, reponse] });
  void ecrire([], [reponse]);
}

/** Remplace la progression par une version fusionnée, après un import. */
export async function remplacer(p: Progression) {
  await ecrire(Object.values(p.etapes), p.reponses);
  changer(p);
}

export async function effacer() {
  await toutEffacer();
  changer({ etapes: {}, reponses: [] });
}

/** Suivi d'une étape, et de quoi le changer. */
export function useEtape(id: string) {
  const p = useProgression();
  const modifier = useCallback((f: Changement) => modifierEtapes([id], f), [id]);
  return { etape: p && (p.etapes[id] ?? etapeVide(id)), modifier };
}
