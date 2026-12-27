// Un monde du parcours : toutes ses étapes, dans l'ordre.
import { etatEtape, JaugeMonde, NOMS_ETAT, NOMS_TYPE } from '../composants/Etapes.tsx';
import { Chevron } from '../composants/Icone.tsx';
import { typographie } from '../composants/typographie.ts';
import { lienVers, parcours } from '../contenu/index.ts';
import { useProgression } from '../progression/magasin.ts';

export function EcranMonde({ monde: m }: { monde: (typeof parcours.mondes)[number] }) {
  const p = useProgression();
  if (!p) return null;
  const finies = m.etapes.filter((e) => etatEtape(p, e.id) === 'finie').length;
  return (
    <div className="lecture seule">
      <header>
        <p className="genre">Monde {m.numero}</p>
        <h1>{m.titre}</h1>
        <p className="discret">{typographie(m.promesse)}</p>
      </header>
      <div className="carte niveau">
        <p>
          <strong>
            {finies} sur {m.etapes.length}
          </strong>
          <span className="discret">étapes terminées</span>
        </p>
        <JaugeMonde p={p} etapes={m.etapes} />
      </div>
      <ul className="liste">
        {m.etapes.map((e) => {
          const etat = etatEtape(p, e.id);
          const contenu = (
            <>
              <span className={`etat-etape ${etat}`} />
              <span className="nom">
                {typographie(e.titre)}
                <small>
                  {NOMS_TYPE[e.type]}, {NOMS_ETAT[etat]}
                </small>
              </span>
            </>
          );
          return (
            <li key={e.id}>
              {etat === 'a-venir' ? (
                <span className="rangee inactive">{contenu}</span>
              ) : (
                <a className="rangee" href={lienVers(e)}>
                  {contenu}
                  <Chevron />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
