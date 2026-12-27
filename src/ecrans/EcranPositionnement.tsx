// Tests de positionnement : Python, maths, machine learning. Ils proposent, l'apprenant décide.
import { useState } from 'react';
import { Charger } from '../composants/Charger.tsx';
import { ChoixMultiple } from '../composants/Exercices.tsx';
import { Pastille, type NomIcone } from '../composants/Icone.tsx';
import { Texte } from '../composants/Texte.tsx';
import { typographie } from '../composants/typographie.ts';
import { chargerQuestions, etapesEcrites, notions, trouverEtape } from '../contenu/index.ts';
import { modifierEtapes, useProgression } from '../progression/magasin.ts';
import { avancer, choisirQuestions, debut, type EtapeAQuestions } from '../progression/positionnement.ts';
import { pluriel } from './mots.ts';

const TESTS: { nom: string; mondes: number[]; icone: NomIcone; couleur: string }[] = [
  { nom: 'Python', mondes: [1, 2], icone: 'code', couleur: '#007aff' },
  { nom: 'Mathématiques', mondes: [3], icone: 'somme', couleur: '#ff9500' },
  { nom: 'Machine learning et IA', mondes: [4, 5, 6], icone: 'courbe', couleur: '#af52de' },
];
type Test = (typeof TESTS)[number];

export function EcranPositionnement() {
  const p = useProgression();
  const [test, setTest] = useState<Test | null>(null);
  if (!p) return null;
  const restantes = (t: Test) => etapesEcrites.filter((e) => t.mondes.includes(e.monde) && e.enseigne.length > 0 && !p.etapes[e.id]?.terminee).map((e) => e.id);
  if (test) return <Passage key={test.nom} test={test} ids={restantes(test)} surFin={() => setTest(null)} />;
  return (
    <div className="lecture seule">
      <h1>Tests de positionnement</h1>
      <p>
        Deux questions par étape, dans l’ordre du parcours. Une étape dont les réponses sont justes peut être marquée comme
        terminée. Rien n’est noté, et le test s’arrête quand la suite devient trop nouvelle.
      </p>
      {TESTS.map((t) => {
        const n = restantes(t).length;
        return (
          <section key={t.nom} className="carte">
            <h2 className="avec-pastille">
              <Pastille nom={t.icone} couleur={t.couleur} />
              {t.nom}
            </h2>
            {n === 0 ? (
              <p className="discret">Tu as déjà terminé toutes les étapes écrites.</p>
            ) : (
              <>
                <p>
                  {pluriel(2 * n, 'question')} au plus, sur les {pluriel(n, 'étape')} que tu n’as pas terminées.
                </p>
                <button type="button" className="bouton secondaire" onClick={() => setTest(t)}>
                  {typographie(`Commencer le test : ${t.nom}`)}
                </button>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Passage({ test, ids, surFin }: { test: Test; ids: string[]; surFin: () => void }) {
  // La liste est figée au départ : valider des étapes ne doit pas changer le test en cours.
  const [figees] = useState(ids);
  return (
    <Charger
      charger={() =>
        Promise.all(
          figees.map(async (id): Promise<EtapeAQuestions> => ({ id, titre: trouverEtape(id)!.titre, questions: choisirQuestions(await chargerQuestions(id)) })),
        )
      }
      echec={<p className="lecture seule">Les questions n’ont pas pu être chargées. Recharge l’app et réessaie.</p>}
    >
      {(etapes) => <Questions test={test} etapes={etapes} surFin={surFin} />}
    </Charger>
  );
}

const NE_SAIS_PAS = -1;

function Questions({ test, etapes, surFin }: { test: Test; etapes: EtapeAQuestions[]; surFin: () => void }) {
  const [avancee, setAvancee] = useState(debut);
  const [choisi, setChoisi] = useState<number | null>(null);
  if (avancee.fini) return <Verdict validees={avancee.validees} arrete={avancee.etape < etapes.length} surFin={surFin} />;
  const etape = etapes[avancee.etape]!;
  const question = etape.questions[avancee.question]!;
  return (
    <div className="lecture seule">
      <p className="genre">{typographie(`Test ${test.nom}, étape ${avancee.etape + 1} sur ${etapes.length} : ${etape.titre}`)}</p>
      <h1>{notions[question.notion]!.nom}</h1>
      <ChoixMultiple key={question.question + (question.code ?? '')} question={question} choisi={choisi} corrigee={choisi !== null} texteChoix={trouverEtape(etape.id)!.type === 'fiche'} surChoix={setChoisi} />
      {choisi === null ? (
        <div className="commandes">
          <button type="button" className="bouton secondaire" onClick={() => setChoisi(NE_SAIS_PAS)}>
            Je ne sais pas
          </button>
          <button type="button" className="bouton texte" onClick={() => setAvancee({ ...avancee, fini: true })}>
            Arrêter le test
          </button>
        </div>
      ) : (
        <>
          <p className="verdict" role="status">
            {choisi === question.bonne ? 'Juste.' : choisi === NE_SAIS_PAS ? 'C’est noté, voici la réponse.' : 'Pas cette fois, voici pourquoi.'}
          </p>
          <Texte>{question.explication}</Texte>
          <div className="commandes">
            <button
              type="button"
              className="bouton principal"
              onClick={() => {
                setAvancee(avancer(avancee, etapes, choisi === question.bonne));
                setChoisi(null);
                window.scrollTo({ top: 0 });
              }}
            >
              Continuer
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Verdict({ validees, arrete, surFin }: { validees: string[]; arrete: boolean; surFin: () => void }) {
  return (
    <div className="lecture seule">
      <h1>Résultat du test</h1>
      {validees.length === 0 ? (
        <>
          <p>Aucune étape validée : commence le parcours à la première leçon, il est fait pour ça.</p>
          <a className="bouton principal" href="#/">
            Voir le parcours
          </a>
        </>
      ) : (
        <>
          <p>
            {arrete && 'Le test s’est arrêté là où la suite devient nouvelle. '}
            Tu maîtrises {pluriel(validees.length, 'étape')} :
          </p>
          <ul className="liste">
            {validees.map((id) => (
              <li key={id} className="rangee">{typographie(trouverEtape(id)!.titre)}</li>
            ))}
          </ul>
          <p>
            Si tu les marques comme terminées, elles restent ouvertes, et leurs notions reviennent en révision dans 7 jours
            pour confirmer.
          </p>
          <div className="commandes">
            <a
              className="bouton principal"
              href="#/"
              onClick={() => modifierEtapes(validees, (e) => (e.terminee ? e : { ...e, terminee: new Date().toISOString(), parTest: true }))}
            >
              Marquer comme terminées
            </a>
            <button type="button" className="bouton secondaire" onClick={surFin}>
              Ne rien changer
            </button>
          </div>
        </>
      )}
    </div>
  );
}
