// Déroulé commun aux leçons et aux fiches : une page à la fois, sans jamais bloquer.
import { useEffect, useRef, type ReactNode } from 'react';
import type { ProgressionEtape } from '../progression/base.ts';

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
  pages: Page[];
  etape: ProgressionEtape;
  modifier: (f: (e: ProgressionEtape) => ProgressionEtape) => void;
}

export function Deroule({ titre, monde, pages, etape, modifier }: Props) {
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
          <a
            className="bouton principal"
            href="#/"
            onClick={() => modifier((e) => ({ ...e, position: 0, terminee: e.terminee ?? new Date().toISOString() }))}
          >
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
