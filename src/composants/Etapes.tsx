// Où en est chaque étape du parcours, et la jauge d'un monde.
import { estEcrite, type Etape } from '../contenu/index.ts';
import type { Progression } from '../progression/regles.ts';

export type EtatEtape = 'finie' | 'commencee' | 'ouverte' | 'a-venir';
export const NOMS_ETAT: Record<EtatEtape, string> = { finie: 'terminée', commencee: 'commencée', ouverte: 'disponible', 'a-venir': 'à venir' };
export const NOMS_TYPE = { lecon: 'Leçon', fiche: 'Maths', notebook: 'Notebook', boss: 'Projet boss' };

export function etatEtape(p: Progression, id: string): EtatEtape {
  const s = p.etapes[id];
  if (s?.terminee) return 'finie';
  if (!estEcrite(id)) return 'a-venir';
  return s ? 'commencee' : 'ouverte';
}

export function JaugeMonde({ p, etapes }: { p: Progression; etapes: Etape[] }) {
  const finies = etapes.filter((e) => etatEtape(p, e.id) === 'finie').length;
  return (
    <span className="jauge" role="img" aria-label={`${finies} étapes terminées sur ${etapes.length}`}>
      <span className="pleine" style={{ width: `${(100 * finies) / etapes.length}%` }} />
    </span>
  );
}
