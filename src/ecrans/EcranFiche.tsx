import { useState } from 'react';
import { Atelier } from '../composants/Atelier.tsx';
import { montrerSymbole } from '../composants/Definition.tsx';
import { PageExerciceChoix, PageExerciceCode, PageExerciceNumerique } from '../composants/Exercices.tsx';
import { Formule } from '../composants/Formule.tsx';
import { GraphiqueSomme } from '../composants/GraphiqueSomme.tsx';
import { Chevron } from '../composants/Icone.tsx';
import { Manipuler } from '../composants/Manipuler.tsx';
import { EnLigne, Texte } from '../composants/Texte.tsx';
import { typographie } from '../composants/typographie.ts';
import { estEcrite, lienVers, symboles, trouverEtape } from '../contenu/index.ts';
import { useEtape } from '../progression/magasin.ts';
import type { Calcul, Fiche } from '../schemas/contenu.ts';
import { Deroule, type Page } from './Deroule.tsx';
import { outilsEtape } from './EcranLecon.tsx';

export function EcranFiche({ fiche, titre, monde }: { fiche: Fiche; titre: string; monde: string }) {
  const { etape, modifier } = useEtape(fiche.id);
  if (!etape) return null;
  const o = outilsEtape(etape, modifier);
  const code = fiche.python.code.trimEnd();
  const pages: Page[] = [
    {
      id: 'idee',
      nom: 'L’idée',
      contenu: (
        <div className="lecture seule">
          <Texte>{fiche.intuition}</Texte>
        </div>
      ),
    },
    {
      id: 'formule',
      nom: 'La formule',
      contenu: (
        <div className="lecture seule">
          <p className="discret">Touche un symbole pour voir ce qu’il veut dire.</p>
          {fiche.formules.map((f) => (
            <section key={f.latex} className="carte-formule">
              <h2>{typographie(f.nom)}</h2>
              <Formule latex={f.latex} bloc />
              <p className="voix">{typographie(`« ${f.lecture} »`)}</p>
              <ul className="symboles">
                {f.symboles.map((id) => (
                  <li key={id}>
                    <button type="button" onClick={() => montrerSymbole(id)}>
                      <Formule latex={symboles[id]!.latex} />
                      <span>{symboles[id]!.nom}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="discret">Tu retrouveras ces formules à tout moment dans l’onglet Formules.</p>
        </div>
      ),
    },
    {
      id: 'calcul',
      nom: 'À la main',
      contenu: (
        <div className="lecture seule">
          <p className="discret">Essaie de trouver chaque ligne avant de l’afficher.</p>
          {fiche.calculs.map((c) => (
            <EtapesCalcul key={c.intro} calcul={c} />
          ))}
        </div>
      ),
    },
    {
      id: 'python',
      nom: 'En Python',
      contenu: (
        <div className="duo">
          <div className="lecture">
            <h2>Vérifier avec Python</h2>
            <Texte>{fiche.python.intro}</Texte>
            {fiche.python.remarque && <Texte>{fiche.python.remarque}</Texte>}
          </div>
          <Atelier
            code={o.brouillon('python') ?? code}
            depart={code}
            etiquette="Calcul à vérifier"
            bibliotheques={fiche.bibliotheques}
            surChangement={o.surBrouillon('python')}
          />
        </div>
      ),
    },
    ...(fiche.graphique
      ? [
          {
            id: 'graphique',
            nom: 'Manipuler',
            contenu: fiche.graphique.type === 'somme' ? <GraphiqueSomme graphique={fiche.graphique} /> : <Manipuler {...fiche.graphique} />,
          },
        ]
      : []),
    ...fiche.exercices.map((exercice, i): Page => {
      return {
        id: exercice.id,
        nom: `Exercice ${i + 1} sur ${fiche.exercices.length}`,
        exercice: exercice.id,
        contenu:
          exercice.type === 'numerique' ? (
            <PageExerciceNumerique exercice={exercice} {...o.suivi(exercice.id)} />
          ) : 'choix' in exercice ? (
            <PageExerciceChoix exercice={exercice} {...o.suivi(exercice.id)} />
          ) : (
            <PageExerciceCode exercice={exercice} bibliotheques={fiche.bibliotheques} {...o.exercice(exercice.id)} />
          ),
      };
    }),
    { id: 'retenir', nom: 'Retenir', contenu: <Retenir fiche={fiche} /> },
  ];
  return <Deroule titre={titre} monde={monde} prerequis={fiche.prerequis} pages={pages} etape={etape} modifier={modifier} />;
}

/** Un calcul dont les lignes s'affichent une par une. */
function EtapesCalcul({ calcul, ouvert = false }: { calcul: Pick<Calcul, 'intro' | 'etapes'>; ouvert?: boolean }) {
  const [montrees, setMontrees] = useState(ouvert ? calcul.etapes.length : 1);
  const reste = calcul.etapes.length - montrees;
  return (
    <section className="calcul">
      <Texte>{calcul.intro}</Texte>
      <ol aria-live="polite">
        {calcul.etapes.slice(0, montrees).map((e) => (
          <li key={e.latex}>
            <Formule latex={e.latex} bloc />
            {e.note && (
              <p className="note">
                <EnLigne>{e.note}</EnLigne>
              </p>
            )}
          </li>
        ))}
      </ol>
      {reste > 0 && (
        <div className="commandes">
          <button type="button" className="bouton secondaire" onClick={() => setMontrees(montrees + 1)}>
            Ligne suivante
          </button>
          {reste > 1 && (
            <button type="button" className="bouton texte" onClick={() => setMontrees(calcul.etapes.length)}>
              Tout afficher
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Retenir({ fiche }: { fiche: Fiche }) {
  return (
    <div className="lecture seule">
      <h2>En trois lignes</h2>
      <ol className="resume">
        {fiche.resume.map((l) => (
          <li key={l}>
            <EnLigne>{l}</EnLigne>
          </li>
        ))}
      </ol>
      <h2>À quoi ça sert</h2>
      <ul className="utilite">
        {fiche.utilite.map((u) => {
          const cible = trouverEtape(u.vers)!;
          return (
            <li key={u.vers}>
              {estEcrite(cible.id) ? <a href={lienVers(cible)}>{cible.titre}</a> : <strong>{cible.titre}</strong>}
              {!estEcrite(cible.id) && <span className="discret"> (monde {cible.monde}, à venir)</span>}
              <br />
              <EnLigne>{u.pourquoi}</EnLigne>
            </li>
          );
        })}
      </ul>
      <h2>Ce que l’on suppose</h2>
      <ul>
        {fiche.hypotheses.map((h) => (
          <li key={h}>
            <EnLigne>{h}</EnLigne>
          </li>
        ))}
      </ul>
      {fiche.approfondir.length > 0 && (
        <>
          <h2>Approfondir, si tu veux</h2>
          {fiche.approfondir.map((a) => (
            <details key={a.titre} className="approfondir">
              <summary>
                {typographie(a.titre)}
                <Chevron />
              </summary>
              <EtapesCalcul calcul={a} ouvert />
              <Texte>{a.conclusion}</Texte>
            </details>
          ))}
        </>
      )}
    </div>
  );
}
