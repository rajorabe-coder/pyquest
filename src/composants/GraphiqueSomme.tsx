// Graphique à curseurs : montre quelles valeurs une somme additionne.
import { useId, useState } from 'react';
import type { GraphiqueSomme as Donnees } from '../schemas/contenu.ts';
import { Formule } from './Formule.tsx';
import { Texte } from './Texte.tsx';

export function GraphiqueSomme({ graphique: g }: { graphique: Donnees }) {
  const dernierRang = g.valeurs.length;
  const [debut, setDebut] = useState(1);
  const [fin, setFin] = useState(3);
  const id = useId();
  const dans = (rang: number) => rang >= debut && rang <= fin;
  const retenues = g.valeurs.filter((_, i) => dans(i + 1));
  const total = retenues.reduce((s, v) => s + v, 0);
  const maximum = Math.max(...g.valeurs);
  const latex = `\\sym{somme}{\\sum}_{\\sym{indice}{i}=${debut}}^{${fin}} \\sym{valeur-indicee}{x_i} = ${
    retenues.length > 1 ? `${retenues.join(' + ')} = ` : ''
  }${total}`;
  return (
    <div className="lecture seule graphique">
      <h2>À toi de manipuler</h2>
      <Texte>{g.consigne}</Texte>
      <Formule latex={latex} bloc />
      <p className="sr" role="status">
        Somme du dépôt {debut} au dépôt {fin} : {total} {g.unite}
      </p>
      <div className="barres" role="img" aria-label={g.etiquettes.map((e, i) => `${e} : ${g.valeurs[i]}`).join(', ')}>
        {g.valeurs.map((v, i) => (
          <div key={g.etiquettes[i]} className={dans(i + 1) ? 'barre dedans' : 'barre'}>
            <span className="valeur">{v}</span>
            <span className="colonne" style={{ height: `${(v / maximum) * 9}rem` }} />
            <span className="nom">
              <Formule latex={`x_${i + 1}`} />
            </span>
          </div>
        ))}
      </div>
      <div className="curseurs">
        <label htmlFor={`${id}-debut`}>
          Premier : <strong>{debut}</strong>
        </label>
        <input
          id={`${id}-debut`}
          type="range"
          min={1}
          max={dernierRang}
          value={debut}
          onChange={(e) => {
            const v = Number(e.target.value);
            setDebut(v);
            if (v > fin) setFin(v);
          }}
        />
        <label htmlFor={`${id}-fin`}>
          Dernier : <strong>{fin}</strong>
        </label>
        <input
          id={`${id}-fin`}
          type="range"
          min={1}
          max={dernierRang}
          value={fin}
          onChange={(e) => {
            const v = Number(e.target.value);
            setFin(v);
            if (v < debut) setDebut(v);
          }}
        />
      </div>
    </div>
  );
}
