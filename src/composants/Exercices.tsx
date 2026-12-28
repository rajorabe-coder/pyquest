import { useMemo, useState, type ReactNode } from 'react';
import { melanger, melangerChoix } from '../contenu/melange.ts';
import { pointsExercice, suiviVide, type SuiviExercice } from '../progression/regles.ts';
import type { Issue } from '../python/atelier.ts';
import type { Bibliotheque } from '../python/messages.ts';
import type { ExerciceChoix, ExerciceCode, ExerciceNumerique, ExerciceOrdre, Question } from '../schemas/contenu.ts';
import { Atelier } from './Atelier.tsx';
import { Editeur } from './Editeur.tsx';
import { EnLigne, Lignes, Texte } from './Texte.tsx';

interface PropsSuivi {
  suivi: SuiviExercice;
  surSuivi: (s: SuiviExercice) => void;
}

const reussir = (s: SuiviExercice): SuiviExercice => (s.reussi ? s : { ...s, reussi: new Date().toISOString() });

/** Efface l'aide reçue pour refaire l'exercice seul. La première réussite reste notée. */
const refaire = (s: SuiviExercice): SuiviExercice => {
  const avant = s.avant ?? s.reussi;
  return avant ? { ...suiviVide, avant } : suiviVide;
};

/** Trois indices, l'un après l'autre, puis la solution. */
function Aide({ indices, suivi, surSuivi, surRefaire, children }: PropsSuivi & { indices: string[]; surRefaire: () => void; children: ReactNode }) {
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
      {suivi.solutionVue && (
        <button
          type="button"
          className="bouton secondaire"
          onClick={() => {
            surSuivi(refaire(suivi));
            surRefaire();
          }}
        >
          Refaire sans aide
        </button>
      )}
    </div>
  );
}

const CONSIGNES: Record<ExerciceCode['type'] | 'ordre', string> = {
  completer: 'Code à compléter',
  bug: 'Bug à trouver',
  libre: 'Code libre',
  ordre: 'Lignes à remettre en ordre',
};

interface PropsCode<E> extends PropsSuivi {
  exercice: E;
  bibliotheques: Bibliotheque[];
  fichiers?: Record<string, string>;
  boss?: boolean;
  /** Ce que l'apprenant a écrit, ou null s'il n'a pas commencé. */
  brouillon: string | null;
  surBrouillon: (texte: string) => void;
}

export const PageExercice = ({ exercice, ...p }: PropsCode<ExerciceCode | ExerciceOrdre>) =>
  exercice.type === 'ordre' ? <PageExerciceOrdre exercice={exercice} {...p} /> : <PageExerciceCode exercice={exercice} {...p} />;

export function PageExerciceCode({ exercice, bibliotheques, fichiers, boss, brouillon, surBrouillon, suivi, surSuivi }: PropsCode<ExerciceCode>) {
  const depart = exercice.depart.trimEnd();
  const [essai, setEssai] = useState(0);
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
        key={essai}
        code={brouillon ?? depart}
        depart={depart}
        etiquette={`Ton code pour ${exercice.titre}`}
        bibliotheques={bibliotheques}
        fichiers={fichiers}
        tests={exercice.tests}
        bouton="Exécuter et vérifier"
        surChangement={surBrouillon}
        surIssue={conclure}
      >
        {(issue) => issue?.type === 'termine' && <Controles tests={exercice.tests} arrete={issue.resultat.erreur !== null} reussis={issue.resultat.tests} points={pointsExercice(suivi, boss)} />}
      </Atelier>
      {/* Après l'éditeur sur iPhone, sous la consigne sur Mac. */}
      <Aide
        indices={exercice.indices}
        suivi={suivi}
        surSuivi={surSuivi}
        surRefaire={() => {
          surBrouillon(depart);
          setEssai(essai + 1);
        }}
      >
        <div className="solution">
          <h3>{suivi.reussi ? 'Une solution possible' : 'La solution'}</h3>
          <Editeur code={exercice.solution.trimEnd()} etiquette="Solution" lectureSeule />
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}

/** Lignes mélangées : on les touche dans l'ordre pour écrire le programme. */
function PageExerciceOrdre({ exercice, bibliotheques, fichiers, boss, brouillon, surBrouillon, suivi, surSuivi }: PropsCode<ExerciceOrdre>) {
  const { lignes } = exercice;
  const placees = (brouillon ?? '').split(' ').filter(Boolean).map(Number).filter((i) => i < lignes.length);
  const reste = lignes.length - placees.length;
  const placer = (nouvelles: number[]) => surBrouillon(nouvelles.join(' '));
  const basculer = (i: number) => placer(placees.includes(i) ? placees.filter((l) => l !== i) : [...placees, i]);
  const echanger = (a: number, b: number) => placer(placees.map((l, i) => (i === a ? placees[b]! : i === b ? placees[a]! : l)));
  const programme = placees.map((i) => lignes[i]).join('\n');
  return (
    <div className="duo">
      <div className="lecture">
        <p className="genre">{CONSIGNES.ordre}</p>
        <h2>{exercice.titre}</h2>
        <Texte>{exercice.consigne}</Texte>
        {/* Les lignes gardent leur place : rien ne bouge sous le doigt. */}
        <section className="reserve" aria-label="Lignes à placer">
          <p className="discret">Touche les lignes dans l’ordre du programme. Touche une ligne placée pour la retirer.</p>
          {melanger(exercice.id, lignes.length).map((i) => {
            const rang = placees.indexOf(i);
            return (
              <button key={i} type="button" className="ligne-code" aria-pressed={rang >= 0} onClick={() => basculer(i)}>
                <Lignes>{lignes[i]!}</Lignes>
                {rang >= 0 && (
                  <span className="place">
                    <span className="sr">placée en </span>
                    {rang + 1}
                  </span>
                )}
              </button>
            );
          })}
        </section>
      </div>
      <Atelier
        code={programme}
        depart=""
        etiquette="Ton programme"
        bibliotheques={bibliotheques}
        fichiers={fichiers}
        tests={exercice.tests}
        bouton="Exécuter et vérifier"
        attente={reste > 0 ? `Encore ${reste} ligne${reste > 1 ? 's' : ''} à placer.` : undefined}
        surChangement={() => {}}
        surIssue={(issue) => {
          if (issue.type === 'termine' && issue.resultat.tests.every(Boolean)) surSuivi(reussir(suivi));
        }}
        zone={
          <section className="programme" aria-label="Ton programme">
            {placees.length === 0 && <p className="discret">Ton programme est vide pour l’instant.</p>}
            <ol>
              {placees.map((i, rang) => (
                <li key={i}>
                  <Lignes>{lignes[i]!}</Lignes>
                  <button type="button" className="fleche" disabled={rang === 0} onClick={() => echanger(rang, rang - 1)}>
                    <span className="sr">Monter la ligne {rang + 1}</span>
                  </button>
                  <button type="button" className="fleche bas" disabled={rang === placees.length - 1} onClick={() => echanger(rang, rang + 1)}>
                    <span className="sr">Descendre la ligne {rang + 1}</span>
                  </button>
                </li>
              ))}
            </ol>
            {placees.length > 0 && (
              <button type="button" className="bouton texte" onClick={() => placer([])}>
                Tout retirer
              </button>
            )}
          </section>
        }
      >
        {(issue) => issue?.type === 'termine' && <Controles tests={exercice.tests} arrete={issue.resultat.erreur !== null} reussis={issue.resultat.tests} points={pointsExercice(suivi, boss)} />}
      </Atelier>
      <Aide indices={exercice.indices} suivi={suivi} surSuivi={surSuivi} surRefaire={() => placer([])}>
        <div className="solution">
          <h3>{suivi.reussi ? 'Le programme' : 'La solution'}</h3>
          <Editeur code={lignes.join('\n')} etiquette="Solution" lectureSeule />
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}

/** `arrete` : le programme s'est arrêté sur une erreur. Les contrôles n'ont pas eu lieu, et l'erreur est déjà expliquée. */
function Controles({ tests, reussis, points, arrete }: { tests: ExerciceCode['tests']; reussis: boolean[]; points: number; arrete: boolean }) {
  const tout = reussis.every(Boolean);
  const premier = reussis.indexOf(false);
  return (
    <section className="controles" aria-label="Vérification" aria-live="polite">
      <h3>{tout ? 'Réussi' : 'Pas encore'}</h3>
      {tout && points > 0 && <p className="gain">{points} XP pour cet exercice</p>}
      <ul>
        {tests.map((t, i) => (
          <li key={t.verifie} className={reussis[i] ? 'ok' : 'non'}>
            <span className="marque" role="img" aria-label={reussis[i] ? 'Réussi : ' : 'À revoir : '} />
            <span>
              <EnLigne>{t.verifie}</EnLigne>
              {i === premier && !arrete && (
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

/** Question à choix. On peut réessayer, sauf si elle est corrigée : la bonne réponse est alors montrée. */
export function ChoixMultiple({
  question,
  choisi,
  surChoix,
  texteChoix = false,
  corrigee = false,
}: {
  question: Question;
  choisi: number | null;
  surChoix: (i: number) => void;
  texteChoix?: boolean;
  corrigee?: boolean;
}) {
  const ordre = useMemo(() => melangerChoix(question.choix), [question]);
  // Une réponse est ce qu'un programme affiche, ou bien une phrase, avec sa mise en forme.
  const phrases = texteChoix || !question.code;
  return (
    <fieldset className="choix">
      <legend>
        <Texte>{question.question}</Texte>
      </legend>
      {question.code && (texteChoix ? <pre className="etapes-texte">{question.code.trimEnd()}</pre> : <Editeur code={question.code.trimEnd()} etiquette="Code à lire" lectureSeule />)}
      <div className="options">
        {ordre.map((i) => {
          const c = question.choix[i]!;
          const bonne = i === question.bonne;
          const etat = choisi === i ? (bonne ? 'ok' : 'non') : corrigee && bonne ? 'ok' : '';
          return (
            <button key={c} type="button" aria-pressed={choisi === i} disabled={corrigee} className={`option ${etat}`} onClick={() => surChoix(i)}>
              {/* Un seul bloc : sinon la phrase et son code se rangent dans deux colonnes. */}
              <span>{phrases ? <EnLigne>{c}</EnLigne> : <code>{c}</code>}</span>
              {corrigee && bonne && <span className="sr"> (bonne réponse)</span>}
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
      <Aide indices={exercice.indices} suivi={suivi} surSuivi={surSuivi} surRefaire={() => setChoisi(null)}>
        <div className="solution">
          {!suivi.reussi && (
            <p>
              Réponse : <EnLigne>{exercice.choix[exercice.bonne]!}</EnLigne>
            </p>
          )}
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
          <input inputMode="decimal" autoComplete="off" placeholder="un nombre" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
        </label>
        <button type="submit" className="bouton principal">
          Vérifier
        </button>
      </form>
      <p role="status" className="verdict">
        {verdict}
      </p>
      <Aide
        indices={exercice.indices}
        suivi={suivi}
        surSuivi={surSuivi}
        surRefaire={() => {
          setSaisie('');
          setVerdict('');
        }}
      >
        <div className="solution">
          {!suivi.reussi && <p>Réponse : {String(exercice.reponse).replace('.', ',')}</p>}
          <Texte>{exercice.explication}</Texte>
        </div>
      </Aide>
    </div>
  );
}
