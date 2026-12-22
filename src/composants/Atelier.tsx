// Un éditeur, un bouton pour exécuter, un résultat.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Bibliotheque } from '../python/messages.ts';
import { useExecution } from '../python/usePython.ts';
import type { Issue } from '../python/atelier.ts';
import { Editeur } from './Editeur.tsx';
import { EtatPython, Resultat } from './Resultat.tsx';

const mac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0;

interface Props {
  code: string;
  depart: string;
  etiquette: string;
  bibliotheques: Bibliotheque[];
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
    void lancer({ code: p.code, tests: p.tests, bibliotheques: p.bibliotheques }).then(p.surIssue);
  };
  // Sur iPhone, le résultat arrive souvent sous l'écran : on l'amène sous les yeux.
  const bas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (issue) bas.current?.scrollIntoView({ block: 'nearest' });
  }, [issue]);
  const ligne = issue?.type === 'termine' ? (issue.resultat.erreur?.ligne ?? null) : null;
  return (
    <div className="atelier">
      <Editeur
        code={p.code}
        etiquette={p.etiquette}
        erreurLigne={ligne}
        surChangement={p.surChangement}
        surExecution={executer}
      />
      <div className="commandes">
        {enCours ? (
          <button type="button" className="bouton arreter" onClick={arreter}>
            Arrêter
          </button>
        ) : (
          <button type="button" className="bouton principal" onClick={executer}>
            {p.bouton ?? 'Exécuter'}
          </button>
        )}
        {mac && <span className="discret raccourci">ou Cmd + Entrée</span>}
        {p.code !== p.depart && (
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
      <EtatPython />
      <div ref={bas} className="retour">
        <Resultat enCours={enCours} direct={direct} issue={issue} code={p.code} />
        {p.children?.(issue)}
      </div>
    </div>
  );
}
