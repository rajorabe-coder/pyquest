// D'où l'on vient et où l'on revient : le bouton Retour, le sens de l'animation et la position de lecture.
import { useLayoutEffect, useSyncExternalStore } from 'react';
import { trouverEtape } from './contenu/index.ts';

/** Les cinq onglets. Tout autre écran s'ouvre par-dessus l'un d'eux. */
export const RACINES = ['#/', '#/revision', '#/formules', '#/progres', '#/reglages'];

/** L'écran d'où l'on arrive normalement, quand l'app s'ouvre directement sur une adresse. */
function parent(route: string): string {
  const etape = trouverEtape(/^#\/(?:lecon|fiche|notebook|boss|bilan)\/(.+)$/.exec(route)?.[1] ?? '');
  if (etape) return `#/monde/${etape.monde}`;
  return route === '#/diagnostic' ? '#/reglages' : '#/';
}
export const cheminDirect = (route: string): string[] => (RACINES.includes(route) ? [route] : [...cheminDirect(parent(route)), route]);

const estBilan = (route: string | undefined) => route?.startsWith('#/bilan/') ?? false;
/** Le chemin après un changement d'écran : un onglet repart de zéro, un écran déjà ouvert veut dire « retour ». */
export function suivre(chemin: string[], route: string): string[] {
  if (RACINES.includes(route)) return [route];
  const rang = chemin.lastIndexOf(route);
  if (rang >= 0) return chemin.slice(0, rang + 1);
  // Le bilan prend la place de l'étape finie, et l'étape suivante prend celle du bilan : Retour ramène au parcours.
  const reste = estBilan(route) || estBilan(chemin.at(-1)) ? chemin.slice(0, -1) : chemin;
  return [...reste, route];
}

const lireRoute = () => location.hash || '#/';
type Sens = 'avance' | 'recule' | '';
let etat = { chemin: cheminDirect(lireRoute()), sens: '' as Sens };
const defilements = new Map<string, number>();
const abonnes = new Set<() => void>();

// L'app replace elle-même la page : le navigateur le ferait avant que le nouvel écran soit affiché.
history.scrollRestoration = 'manual';
addEventListener('hashchange', () => {
  const avant = etat.chemin;
  defilements.set(avant.at(-1)!, window.scrollY);
  const chemin = suivre(avant, lireRoute());
  // Entre deux onglets, rien ne glisse : aucun des deux n'est « devant » l'autre.
  const sens = chemin.length > avant.length ? 'avance' : chemin.length < avant.length ? 'recule' : '';
  etat = { chemin, sens };
  for (const a of abonnes) a();
});

export const useNavigation = () =>
  useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    () => etat,
  );

/** Un écran s'ouvre en haut. Quand on y revient, il reprend là où on lisait. */
export function usePositionLecture({ chemin, sens }: { chemin: string[]; sens: Sens }) {
  useLayoutEffect(() => {
    const cible = sens === 'recule' ? (defilements.get(chemin.at(-1)!) ?? 0) : 0;
    window.scrollTo({ top: cible });
    if (window.scrollY >= cible - 1) return;
    // Certains écrans se remplissent un instant plus tard : on attend que la page soit assez longue.
    const suivi = new ResizeObserver(() => {
      window.scrollTo({ top: cible });
      if (window.scrollY >= cible - 1) suivi.disconnect();
    });
    suivi.observe(document.body);
    const fin = setTimeout(() => suivi.disconnect(), 1500);
    return () => (suivi.disconnect(), clearTimeout(fin));
  }, [chemin, sens]);
}
