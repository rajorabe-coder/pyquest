// Une zone de code, un bouton pour exécuter, un résultat.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Bibliotheque } from '../python/messages.ts';
import { useExecution } from '../python/usePython.ts';
import type { Issue } from '../python/atelier.ts';
import { Editeur } from './Editeur.tsx';
import { Fichiers } from './Fichiers.tsx';
import { EtatPython, Resultat } from './Resultat.tsx';

const mac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0;

interface Props {
  code: string;
  depart: string;
  etiquette: string;
  bibliotheques: Bibliotheque[];
  fichiers?: Record<string, string>;
  /** Remplace l'éditeur, par exemple par des lignes à remettre en ordre. */
  zone?: ReactNode;
  /** Affiché à la place du bouton tant que le code n'est pas prêt. */
  attente?: string;
  tests?: { code: string }[];
  bouton?: string;
  surChangement: (code: string) => void;
  surIssue?: (issue: Issue) => void;
  children?: (issue: Issue | null) => ReactNode;
}

export function Atelier(p: Props) {
  const { enCours, direct, issue, lancer, arreter, oublier } = useExecution();
  const executer = () => {
    if (enCours) return;
    void lancer({ code: p.code, tests: p.tests, bibliotheques: p.bibliotheques, fichiers: p.fichiers }).then(p.surIssue);
  };
  // Sur iPhone, le résultat arrive souvent sous l'écran : on l'amène sous les yeux.
  const bas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (issue) bas.current?.scrollIntoView({ block: 'nearest' });
  }, [issue]);
  // Sans éditeur, le code change ligne par ligne : l'ancien résultat ne lui correspond plus.
  const sansEditeur = Boolean(p.zone);
  useEffect(() => {
    if (sansEditeur) oublier();
  }, [sansEditeur, p.code, oublier]);
  const ligne = issue?.type === 'termine' ? (issue.resultat.erreur?.ligne ?? null) : null;
  return (
    <div className="atelier">
      {p.zone ?? (
        <Editeur
          code={p.code}
          etiquette={p.etiquette}
          erreurLigne={ligne}
          surChangement={p.surChangement}
          surExecution={executer}
        />
      )}
      <div className="commandes">
        {enCours ? (
          <button type="button" className="bouton arreter" onClick={arreter}>
            Arrêter
          </button>
        ) : p.attente ? (
          <p className="discret" role="status">
            {p.attente}
          </p>
        ) : (
          <button type="button" className="bouton principal" onClick={executer}>
            {p.bouton ?? 'Exécuter'}
          </button>
        )}
        {mac && !p.zone && <span className="discret raccourci">ou Cmd + Entrée</span>}
        {!p.zone && p.code !== p.depart && (
          <button
            type="button"
            className="bouton texte"
            onClick={() => {
              p.surChangement(p.depart);
              oublier();
            }}
          >
            Remettre le code de départ
          </button>
        )}
      </div>
      {p.fichiers && <Fichiers titre="Fichier fourni :" fichiers={Object.entries(p.fichiers).map(([nom, contenu]) => ({ nom, contenu }))} />}
      <EtatPython />
      <div ref={bas} className="retour">
        <Resultat enCours={enCours} direct={direct} issue={issue} code={p.code} lignesFixes={sansEditeur} />
        {p.children?.(issue)}
      </div>
    </div>
  );
}
