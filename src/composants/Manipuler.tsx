// Page « Manipuler » d'une fiche : une formule, un dessin et des curseurs qui les font changer.
import { useId, useState } from 'react';
import { GRAPHIQUES, type NomGraphique } from '../graphiques/index.ts';
import { ecrire, type Graphique } from '../graphiques/types.ts';
import { Formule } from './Formule.tsx';
import { Scene } from './Scene.tsx';
import { EnLigne, Texte } from './Texte.tsx';
import { typographie } from './typographie.ts';

export function Manipuler({ type, consigne }: { type: NomGraphique; consigne: string }) {
  const { curseurs, dessiner }: Graphique = GRAPHIQUES[type];
  const [valeurs, setValeurs] = useState(() => Object.fromEntries(curseurs.map((c) => [c.id, c.depart])));
  const id = useId();
  const { formules, phrase, cadre, formes, legende } = dessiner(valeurs);
  const changer = (nom: string, v: number) => setValeurs({ ...valeurs, [nom]: v });
  return (
    <div className="lecture seule graphique">
      <h2>À toi de manipuler</h2>
      <Texte>{consigne}</Texte>
      <div className="planche">
        {cadre && formes && (
          <figure>
            <Scene cadre={cadre} formes={formes} resume={phrase} />
            {legende && (
              <figcaption className="legende">
                {legende.map((l) => (
                  <span key={l.nom}>
                    <svg viewBox="0 0 24 10" aria-hidden="true">
                      {l.points ? (
                        <circle className={`rond ${l.trait}`} cx={16} cy={5} r={5} />
                      ) : (
                        <line className={`trace ${l.trait}`} strokeDasharray={l.tirets ? '6 4' : undefined} x1={0} x2={24} y1={5} y2={5} />
                      )}
                    </svg>
                    {l.nom}
                  </span>
                ))}
              </figcaption>
            )}
          </figure>
        )}
        <div className="commande">
          <div className="lignes-formule">
            {formules.map((f, i) => (
              <Formule key={i} latex={f} bloc />
            ))}
          </div>
          <p className="constat" role="status">
            {typographie(phrase)}
          </p>
          {curseurs.map((c) =>
            c.options ? (
              <div key={c.id}>
                <p id={`${id}-${c.id}`}>
                  <EnLigne>{c.nom}</EnLigne>
                </p>
                <div className="segments" role="group" aria-labelledby={`${id}-${c.id}`}>
                  {c.options.map((o, i) => (
                    <button key={o} type="button" aria-pressed={valeurs[c.id] === c.min + i} onClick={() => changer(c.id, c.min + i)}>
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div key={c.id} className="curseur">
                <label htmlFor={`${id}-${c.id}`}>
                  <EnLigne>{c.nom}</EnLigne>
                </label>
                <output htmlFor={`${id}-${c.id}`}>{ecrire(valeurs[c.id]!)}</output>
                <input
                  id={`${id}-${c.id}`}
                  type="range"
                  min={c.min}
                  max={c.max}
                  step={c.pas}
                  value={valeurs[c.id]}
                  onChange={(e) => changer(c.id, Number(e.target.value))}
                />
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
