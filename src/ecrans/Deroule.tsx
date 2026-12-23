// Déroulé commun aux leçons, aux fiches et aux projets boss : une page à la fois, sans jamais bloquer.
import { useEffect, useRef, type ReactNode } from 'react';
import { EnLigne } from '../composants/Texte.tsx';
import { estEcrite, lienVers, trouverEtape } from '../contenu/index.ts';
import { useProgression, type Changement } from '../progression/magasin.ts';
import { suiviVide, type ProgressionEtape } from '../progression/regles.ts';

export interface Page {
  id: string;
  nom: string;
  /** Une page d'exercice est « faite » quand l'exercice est réussi. */
  exercice?: string;
  contenu: ReactNode;
}

interface Props {
  titre: string;
  monde: string;
  prerequis: string[];
  pages: Page[];
  etape: ProgressionEtape;
  modifier: (f: Changement) => void;
}

export function Deroule({ titre, monde, prerequis, pages, etape, modifier }: Props) {
  const position = Math.min(etape.position, pages.length - 1);
  const page = pages[position]!;
  const haut = useRef<HTMLHeadingElement>(null);
  const premier = useRef(true);
  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    haut.current?.focus({ preventScroll: true });
  }, [position]);

  const aller = (p: number) => modifier((e) => ({ ...e, position: p }));
  const reussie = (p: Page) => Boolean(p.exercice && etape.exercices[p.exercice]?.reussi);
  const derniere = position === pages.length - 1;
  /** On note aussi les exercices passés : ils reviendront plus tôt en révision. */
  const terminer = () =>
    modifier((e) => {
      const { parTest: _, ...reste } = e;
      const passes = pages.flatMap((p) => (p.exercice && !e.exercices[p.exercice] ? [[p.exercice, suiviVide] as const] : []));
      return {
        ...reste,
        position: 0,
        terminee: e.terminee ?? new Date().toISOString(),
        exercices: { ...e.exercices, ...Object.fromEntries(passes) },
      };
    });
  const aFaire = page.exercice && !reussie(page);

  return (
    <article className="deroule">
      <header>
        <p className="genre">{monde}</p>
        <h1 ref={haut} tabIndex={-1}>
          {titre}
        </h1>
        <nav aria-label="Pages de la leçon">
          <ol className="jalons">
            {pages.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-current={i === position ? 'step' : undefined}
                  className={reussie(p) ? 'reussie' : i < position ? 'vue' : ''}
                  onClick={() => aller(i)}
                >
                  <span className="sr">
                    {reussie(p) ? 'Réussi : ' : ''}
                    {p.nom}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="page-nom" aria-hidden="true">
            {page.nom}
          </p>
        </nav>
      </header>
      {position === 0 && <Prerequis ids={prerequis} />}
      <div key={page.id} className="page">
        {page.contenu}
      </div>
      <footer className="suite">
        {position > 0 && (
          <button type="button" className="bouton secondaire" onClick={() => aller(position - 1)}>
            Revenir
          </button>
        )}
        {derniere ? (
          <a className="bouton principal" href={`#/bilan/${etape.id}`} onClick={terminer}>
            Terminer
          </a>
        ) : (
          <button type="button" className={aFaire ? 'bouton secondaire' : 'bouton principal'} onClick={() => aller(position + 1)}>
            {aFaire ? 'Passer pour l’instant' : 'Continuer'}
          </button>
        )}
      </footer>
    </article>
  );
}

/** Prévient sans bloquer quand une étape précédente n'est pas terminée. */
function Prerequis({ ids }: { ids: string[] }) {
  const progression = useProgression();
  const manquants = ids.filter((id) => estEcrite(id) && !progression?.etapes[id]?.terminee).map((id) => trouverEtape(id)!);
  if (!progression || manquants.length === 0) return null;
  return (
    <p className="prerequis">
      Cette étape s’appuie sur{' '}
      {manquants.map((e, i) => (
        <span key={e.id}>
          {i > 0 && (i === manquants.length - 1 ? ' et ' : ', ')}
          <a href={lienVers(e)}>
            <EnLigne>{e.titre}</EnLigne>
          </a>
        </span>
      ))}
      . Tu peux quand même continuer.
    </p>
  );
}
