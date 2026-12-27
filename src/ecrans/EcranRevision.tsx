// Révisions espacées : une question par notion, au bon moment.
import { useState } from 'react';
import { Charger } from '../composants/Charger.tsx';
import { ChoixMultiple } from '../composants/Exercices.tsx';
import { EtatPython, Resultat } from '../composants/Resultat.tsx';
import { Texte } from '../composants/Texte.tsx';
import { typographie } from '../composants/typographie.ts';
import { chargerQuestions, etapeDe, etapes, etapesEcrites, lienVers, notions, trouverEtape } from '../contenu/index.ts';
import { repondre, useProgression } from '../progression/magasin.ts';
import type { QuestionNotion } from '../progression/positionnement.ts';
import { dues, jour, pointsReponse, suivreNotion, suivreNotions, type SuiviNotion } from '../progression/regles.ts';
import { useExecution } from '../python/usePython.ts';
import { pluriel, quand } from './mots.ts';

const PAR_SEANCE = 10;
const PAR_ENTRAINEMENT = 5;

export function EcranRevision() {
  const p = useProgression();
  const [seance, setSeance] = useState<SuiviNotion[] | null>(null);
  if (!p) return null;
  const maintenant = new Date();
  // Une notion dont la leçon n'est plus écrite n'a plus de question : on ne la propose pas.
  const suivis = suivreNotions(etapesEcrites, p, maintenant);
  const aRevoir = dues(suivis, maintenant);
  if (seance) return <Seance file={seance} surFin={() => setSeance(null)} />;

  const prevues = suivis.filter((s) => s.echeance && !aRevoir.includes(s)).sort((a, b) => (a.echeance! < b.echeance! ? -1 : 1));
  const apprises = suivis.filter((s) => p.etapes[s.etape]?.terminee);
  return (
    <div className="lecture seule">
      <h1>Réviser</h1>
      {aRevoir.length > 0 ? (
        <>
          <p>
            {pluriel(aRevoir.length, 'notion')} à revoir aujourd’hui, avec une question chacune. Une erreur n’enlève rien :
            la notion revient simplement demain.
          </p>
          <button type="button" className="bouton principal" onClick={() => setSeance(aRevoir.slice(0, PAR_SEANCE))}>
            Commencer {aRevoir.length > PAR_SEANCE ? `par ${PAR_SEANCE}` : ''}
          </button>
        </>
      ) : apprises.length === 0 ? (
        <>
          <p>
            Rien à revoir pour l’instant. Termine une première leçon : ses notions reviendront ici après 1, 3, 7 puis 21
            jours, juste avant que tu les oublies.
          </p>
          <a className="bouton principal" href="#/">
            Voir le parcours
          </a>
        </>
      ) : (
        <>
          <p>Rien à revoir aujourd’hui. C’est le bon moment pour une nouvelle leçon.</p>
          <div className="commandes">
            <a className="bouton principal" href="#/">
              Voir le parcours
            </a>
            <button
              type="button"
              className="bouton secondaire"
              onClick={() => setSeance([...apprises].sort((a, b) => a.reponses - b.reponses).slice(0, PAR_ENTRAINEMENT))}
            >
              S’entraîner quand même
            </button>
          </div>
        </>
      )}
      {prevues.length > 0 && (
        <>
          <h2>À venir</h2>
          <ul className="liste">
            {prevues.slice(0, 8).map((s) => (
              <li key={s.notion} className="rangee">
                <span className="nom">
                  {notions[s.notion]!.nom}
                  <small>{quand(s.echeance!, maintenant)}</small>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Seance({ file, surFin }: { file: SuiviNotion[]; surFin: () => void }) {
  const [rang, setRang] = useState(0);
  const [justes, setJustes] = useState(0);
  const suivi = file[rang];
  if (!suivi) {
    return (
      <div className="lecture seule">
        <h1>Séance terminée</h1>
        <p role="status">
          {pluriel(justes, 'bonne réponse', 'bonnes réponses')} sur {file.length}. {justes < file.length && 'Les notions manquées reviennent demain.'}
        </p>
        <div className="commandes">
          <button type="button" className="bouton principal" onClick={surFin}>
            Continuer
          </button>
          <a className="bouton secondaire" href="#/progres">
            Voir mes progrès
          </a>
        </div>
      </div>
    );
  }
  return (
    <Charger
      key={suivi.notion}
      charger={() => chargerQuestions(suivi.etape)}
      echec={<p className="lecture seule">Cette question n’a pas pu être chargée. Recharge l’app et réessaie.</p>}
    >
      {(questions) => {
        const siennes = questions.filter((q) => q.notion === suivi.notion);
        return (
          <PageQuestion
            suivi={suivi}
            question={siennes[suivi.reponses % siennes.length]!}
            avancement={`Question ${rang + 1} sur ${file.length}`}
            surReponse={(juste) => {
              repondre(suivi.notion, juste);
              if (juste) setJustes(justes + 1);
            }}
            surSuite={() => {
              setRang(rang + 1);
              window.scrollTo({ top: 0 });
            }}
          />
        );
      }}
    </Charger>
  );
}

function PageQuestion({
  suivi,
  question,
  avancement,
  surReponse,
  surSuite,
}: {
  suivi: SuiviNotion;
  question: QuestionNotion;
  avancement: string;
  surReponse: (juste: boolean) => void;
  surSuite: () => void;
}) {
  const [choisi, setChoisi] = useState<number | null>(null);
  const p = useProgression()!;
  const etape = etapeDe.get(suivi.notion)!;
  const juste = choisi === question.bonne;
  const suite = suivreNotion(suivi.notion, suivi.etape, p, jour(new Date()));
  return (
    <div className="lecture seule">
      <p className="genre">{avancement}</p>
      <h1>{notions[suivi.notion]!.nom}</h1>
      <ChoixMultiple
        question={question}
        choisi={choisi}
        corrigee={choisi !== null}
        texteChoix={etape.type === 'fiche'}
        surChoix={(i) => {
          setChoisi(i);
          surReponse(i === question.bonne);
        }}
      />
      {choisi !== null && (
        <>
          <p className="verdict" role="status">
            {typographie(
              `${juste ? 'Juste' : 'Pas cette fois'}, +${pointsReponse(juste)} XP. ${
                suite.echeance ? `Prochaine révision : ${quand(suite.echeance, new Date())}.` : 'Cette notion est acquise, elle ne reviendra plus.'
              }`,
            )}
          </p>
          <Texte>{question.explication}</Texte>
          {question.code && etape.type === 'lecon' && <Preuve key={question.code} code={question.code} bibliotheques={question.bibliotheques} />}
          <div className="commandes">
            <button type="button" className="bouton principal" onClick={surSuite}>
              Continuer
            </button>
            {!juste && (
              <a className="bouton texte" href={lienVers(etape)}>
                {typographie(`Relire « ${trouverEtape(suivi.etape)!.titre} »`)}
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Lance le code de la question, pour voir la vraie réponse de Python. */
function Preuve({ code, bibliotheques }: { code: string; bibliotheques: QuestionNotion['bibliotheques'] }) {
  const { enCours, direct, issue, lancer } = useExecution();
  if (!enCours && !issue) {
    return (
      <div>
        <button type="button" className="bouton secondaire" onClick={() => void lancer({ code, bibliotheques })}>
          Lancer ce code
        </button>
      </div>
    );
  }
  return (
    <div>
      <EtatPython />
      <Resultat enCours={enCours} direct={direct} issue={issue} code={code} />
    </div>
  );
}

/** Nombre de notions à revoir, pour le menu. */
export function useNombreARevoir() {
  const p = useProgression();
  if (!p) return 0;
  const maintenant = new Date();
  return dues(suivreNotions(etapes.filter((e) => p.etapes[e.id]?.terminee), p, maintenant), maintenant).length;
}
