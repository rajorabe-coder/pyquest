import { useState } from 'react';
import { Atelier } from '../composants/Atelier.tsx';
import { ChoixMultiple, PageExerciceCode, suiviVide } from '../composants/Exercices.tsx';
import { EnLigne, Texte } from '../composants/Texte.tsx';
import { EtatPython, Resultat } from '../composants/Resultat.tsx';
import type { ProgressionEtape } from '../progression/base.ts';
import { useEtape } from '../progression/useEtape.ts';
import { useExecution } from '../python/usePython.ts';
import type { Lecon } from '../schemas/contenu.ts';
import { Deroule, type Page } from './Deroule.tsx';

type Modifier = (f: (e: ProgressionEtape) => ProgressionEtape) => void;

/** Raccourcis pour lire et écrire un brouillon ou le suivi d'un exercice. */
export function outilsEtape(etape: ProgressionEtape, modifier: Modifier) {
  return {
    brouillon: (cle: string, depart: string) => etape.brouillons[cle] ?? depart,
    surBrouillon: (cle: string) => (code: string) =>
      modifier((e) => ({ ...e, brouillons: { ...e.brouillons, [cle]: code } })),
    suivi: (cle: string) => etape.exercices[cle] ?? suiviVide,
    surSuivi: (cle: string) => (s: typeof suiviVide) =>
      modifier((e) => ({ ...e, exercices: { ...e.exercices, [cle]: s } })),
  };
}

export function EcranLecon({ lecon, titre, monde }: { lecon: Lecon; titre: string; monde: string }) {
  const { etape, modifier } = useEtape(lecon.id);
  if (!etape) return null;
  const o = outilsEtape(etape, modifier);
  const exemple = lecon.exemple.code.trimEnd();
  const pages: Page[] = [
    {
      id: 'decouvrir',
      nom: 'Découvrir',
      contenu: (
        <div className="duo">
          <div className="lecture">
            <Texte>{lecon.situation}</Texte>
            <h2>Un exemple à lancer</h2>
            <Texte>{lecon.exemple.intro}</Texte>
          </div>
          <Atelier
            code={o.brouillon('exemple', exemple)}
            depart={exemple}
            etiquette="Exemple à modifier"
            bibliotheques={lecon.bibliotheques}
            surChangement={o.surBrouillon('exemple')}
          >
            {(issue) =>
              issue?.type === 'termine' && (
                <div className="a-essayer">
                  <h3>À essayer</h3>
                  <Texte>{lecon.exemple.a_essayer}</Texte>
                </div>
              )
            }
          </Atelier>
        </div>
      ),
    },
    { id: 'predire', nom: 'Prédire', contenu: <Prediction lecon={lecon} /> },
    ...lecon.exercices.map((exercice, i): Page => {
      const depart = exercice.depart.trimEnd();
      return {
        id: exercice.id,
        nom: `Exercice ${i + 1} sur ${lecon.exercices.length}`,
        exercice: exercice.id,
        contenu: (
          <PageExerciceCode
            exercice={exercice}
            bibliotheques={lecon.bibliotheques}
            code={o.brouillon(exercice.id, depart)}
            surCode={o.surBrouillon(exercice.id)}
            suivi={o.suivi(exercice.id)}
            surSuivi={o.surSuivi(exercice.id)}
          />
        ),
      };
    }),
    {
      id: 'retenir',
      nom: 'Retenir',
      contenu: (
        <div className="lecture seule">
          <h2>En trois lignes</h2>
          <ol className="resume">
            {lecon.resume.map((l) => (
              <li key={l}>
                <EnLigne>{l}</EnLigne>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
  ];
  return <Deroule titre={titre} monde={monde} pages={pages} etape={etape} modifier={modifier} />;
}

function Prediction({ lecon }: { lecon: Lecon }) {
  const [choisi, setChoisi] = useState<number | null>(null);
  const { enCours, direct, issue, lancer } = useExecution();
  const { prediction: q, bibliotheques } = lecon;
  return (
    <div className="lecture seule">
      <h2>Que va afficher ce code ?</h2>
      <ChoixMultiple
        question={q}
        choisi={choisi}
        surChoix={(i) => {
          setChoisi(i);
          if (!issue && !enCours) void lancer({ code: q.code!, bibliotheques });
        }}
      />
      {choisi !== null && (
        <>
          <h3>Ce que Python affiche vraiment</h3>
          <EtatPython />
          <Resultat enCours={enCours} direct={direct} issue={issue} code={q.code!} />
          <p className="verdict" role="status">
            {choisi === q.bonne ? 'Bien vu.' : 'Ce n’était pas ça, et c’est normal : voici pourquoi.'}
          </p>
          <Texte>{q.explication}</Texte>
        </>
      )}
    </div>
  );
}
