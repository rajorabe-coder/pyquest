import { useState, type ReactNode } from 'react';
import type { ProgressionEtape } from '../progression/base.ts';
import type { Issue } from '../python/atelier.ts';
import type { Bibliotheque } from '../python/messages.ts';
import type { ExerciceChoix, ExerciceCode, ExerciceNumerique, Question } from '../schemas/contenu.ts';
import { Atelier } from './Atelier.tsx';
import { Editeur } from './Editeur.tsx';
import { EnLigne, Texte } from './Texte.tsx';

type Suivi = ProgressionEtape['exercices'][string];
export const suiviVide: Suivi = { reussi: null, indices: 0, solutionVue: false };

interface PropsSuivi {
  suivi: Suivi;
  surSuivi: (s: Suivi) => void;
}

const reussir = (s: Suivi): Suivi => (s.reussi ? s : { ...s, reussi: new Date().toISOString() });

/** Trois indices, l'un après l'autre, puis la solution. */
function Aide({ indices, suivi, surSuivi, children }: PropsSuivi & { indices: string[]; children: ReactNode }) {
  const montres = indices.slice(0, suivi.indices);
  return (
    <div className="aide">
      {montres.length > 0 && (
        <ol className="indices">
          {montres.map((i) => (
            <li key={i}>
              <EnLigne>{i}</EnLigne>
            </li>
          ))}
        </ol>
      )}
      {!suivi.reussi && suivi.indices < indices.length && (
        <button type="button" className="bouton secondaire" onClick={() => surSuivi({ ...suivi, indices: suivi.indices + 1 })}>
          {suivi.indices === 0 ? 'Voir un indice' : `Voir l’indice ${suivi.indices + 1} sur ${indices.length}`}
        </button>
      )}
      {!suivi.reussi && !suivi.solutionVue && suivi.indices >= indices.length && (
        <button type="button" className="bouton secondaire" onClick={() => surSuivi({ ...suivi, solutionVue: true })}>
          Voir la solution expliquée
        </button>
      )}
      {(suivi.reussi || suivi.solutionVue) && children}
    </div>
  );
}

const CONSIGNES: Record<ExerciceCode['type'], string> = {
  completer: 'Code à compléter',
  bug: 'Bug à trouver',
  libre: 'Code libre',
};

export function PageExerciceCode({
  exercice,
  bibliotheques,
  code,
  surCode,
  suivi,
  surSuivi,
}: PropsSuivi & {
  exercice: ExerciceCode;
  bibliotheques: Bibliotheque[];
  code: string;
  surCode: (code: string) => void;
}) {
  const conclure = (issue: Issue) => {
    if (issue.type === 'termine' && issue.resultat.tests.every(Boolean)) surSuivi(reussir(suivi));
  };
  return (
    <div className="duo">
      <div className="lecture">
        <p className="genre">{CONSIGNES[exercice.type]}</p>
        <h2>{exercice.titre}</h2>
        <Texte>{exercice.consigne}</Texte>
      </div>
      <Atelier
        code={code}
        depart={exercice.depart.trimEnd()}
        etiquette={`Ton code pour ${exercice.titre}`}
        bibliotheques={bibliotheques}
        tests={exercice.tests}
        bouton="Exécuter et vérifier"
        surChangement={surCode}
        surIssue={conclure}
      >
        {(issue) => issue?.type === 'termine' && <Controles exercice={exercice} reussis={issue.resultat.tests} />}
      </Atelier>
      {/* Après l'éditeur sur iPhone, sous la consigne sur Mac. */}
      <Aide indices={exercice.indices} suivi={suivi} surSuivi={surSuivi}>
        <div className="solution">
          <h3>{suivi.reussi ? 'Une solution possible' : 'La solution'}</h3>
          <Editeur code={exercice.solution.trimEnd()} etiquette="Solution" lectureSeule />
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}

function Controles({ exercice, reussis }: { exercice: ExerciceCode; reussis: boolean[] }) {
  const tout = reussis.every(Boolean);
  const premier = reussis.indexOf(false);
  return (
    <section className="controles" aria-label="Vérification" aria-live="polite">
      <h3>{tout ? 'Réussi' : 'Pas encore'}</h3>
      <ul>
        {exercice.tests.map((t, i) => (
          <li key={t.verifie} className={reussis[i] ? 'ok' : 'non'}>
            <span className="marque" role="img" aria-label={reussis[i] ? 'Réussi : ' : 'À revoir : '} />
            <span>
              <EnLigne>{t.verifie}</EnLigne>
              {i === premier && (
                <span className="conseil">
                  <EnLigne>{t.aide}</EnLigne>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Question à choix. Une mauvaise réponse n'est jamais bloquante : on peut réessayer. */
export function ChoixMultiple({
  question,
  choisi,
  surChoix,
  texteChoix = false,
}: {
  question: Question;
  choisi: number | null;
  surChoix: (i: number) => void;
  texteChoix?: boolean;
}) {
  return (
    <fieldset className="choix">
      <legend>
        <Texte>{question.question}</Texte>
      </legend>
      {question.code && (texteChoix ? <pre className="etapes-texte">{question.code.trimEnd()}</pre> : <Editeur code={question.code.trimEnd()} etiquette="Code à lire" lectureSeule />)}
      <div className="options">
        {question.choix.map((c, i) => {
          const etat = choisi === i ? (i === question.bonne ? 'ok' : 'non') : '';
          return (
            <button key={c} type="button" aria-pressed={choisi === i} className={`option ${etat}`} onClick={() => surChoix(i)}>
              {texteChoix ? c : <code>{c}</code>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function PageExerciceChoix({ exercice, suivi, surSuivi }: PropsSuivi & { exercice: ExerciceChoix }) {
  const [choisi, setChoisi] = useState<number | null>(suivi.reussi ? exercice.bonne : null);
  return (
    <div className="lecture seule">
      <p className="genre">{exercice.type === 'erreur' ? 'Erreur à trouver' : exercice.type === 'dimensions' ? 'Dimensions' : 'Lecture de formule'}</p>
      <h2>{exercice.titre}</h2>
      <ChoixMultiple
        question={exercice}
        choisi={choisi}
        texteChoix
        surChoix={(i) => {
          setChoisi(i);
          if (i === exercice.bonne) surSuivi(reussir(suivi));
        }}
      />
      <p role="status" className="verdict">
        {choisi !== null && (choisi === exercice.bonne ? 'Réussi' : 'Pas encore. Réessaie, ou demande un indice.')}
      </p>
      <Aide indices={exercice.indices} suivi={suivi} surSuivi={surSuivi}>
        <div className="solution">
          {!suivi.reussi && <p>Réponse : {exercice.choix[exercice.bonne]}</p>}
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}

export function PageExerciceNumerique({ exercice, suivi, surSuivi }: PropsSuivi & { exercice: ExerciceNumerique }) {
  const [saisie, setSaisie] = useState(suivi.reussi ? String(exercice.reponse).replace('.', ',') : '');
  const [verdict, setVerdict] = useState('');
  const verifier = () => {
    // Ici on répond comme sur papier : la virgule et le point sont acceptés.
    const valeur = Number(saisie.trim().replace(/\s/g, '').replace(',', '.'));
    if (saisie.trim() === '' || Number.isNaN(valeur)) {
      setVerdict('Écris un nombre, par exemple 12 ou 7,5.');
    } else if (Math.abs(valeur - exercice.reponse) <= exercice.tolerance) {
      setVerdict('Réussi');
      surSuivi(reussir(suivi));
    } else {
      setVerdict('Pas encore. Réessaie, ou demande un indice.');
    }
  };
  return (
    <div className="lecture seule">
      <p className="genre">Calcul</p>
      <h2>{exercice.titre}</h2>
      <Texte>{exercice.consigne}</Texte>
      <form
        className="reponse"
        onSubmit={(e) => {
          e.preventDefault();
          verifier();
        }}
      >
        <label>
          Ta réponse
          <input inputMode="decimal" autoComplete="off" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </label>
        <button type="submit" className="bouton principal">
          Vérifier
        </button>
      </form>
      <p role="status" className="verdict">
        {verdict}
      </p>
      <Aide indices={exercice.indices} suivi={suivi} surSuivi={surSuivi}>
        <div className="solution">
          {!suivi.reussi && <p>Réponse : {String(exercice.reponse).replace('.', ',')}</p>}
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}
