// Formulaire et glossaire des symboles. Tout vient des fiches écrites, donc rien n'est à recopier ici.
import { useState } from 'react';
import { Charger } from '../composants/Charger.tsx';
import { Formule } from '../composants/Formule.tsx';
import { typographie } from '../composants/typographie.ts';
import { chargerFiches, estEcrite, lienVers, symboles, trouverEtape } from '../contenu/index.ts';
import { chercher } from '../contenu/recherche.ts';
import { useProgression } from '../progression/magasin.ts';
import type { Fiche } from '../schemas/contenu.ts';
import { pluriel } from './mots.ts';

type Vue = 'formules' | 'symboles';
/** Gardé quand on ouvre une fiche puis que l'on revient. */
const memoire: { mots: string; vue: Vue } = { mots: '', vue: 'formules' };

export const EcranFormules = () => (
  <Charger charger={chargerFiches} echec={<p className="lecture seule">Le formulaire n’a pas pu être chargé. Recharge l’app et réessaie.</p>}>
    {(fiches) => <Formulaire fiches={fiches} />}
  </Charger>
);

function Formulaire({ fiches }: { fiches: Fiche[] }) {
  const p = useProgression();
  const [{ mots, vue }, setEtat] = useState(memoire);
  const changer = (nouveau: Partial<typeof memoire>) => setEtat({ ...Object.assign(memoire, nouveau) });
  if (!p) return null;
  const formules = chercher(
    mots,
    fiches.flatMap((f) => f.formules.map((x) => ({ ...x, fiche: f.id }))),
    (f) => [f.nom, f.lecture, trouverEtape(f.fiche)!.titre, ...f.symboles.map((s) => symboles[s]!.nom)],
  );
  const signes = chercher(
    mots,
    Object.entries(symboles).filter(([, s]) => estEcrite(s.fiche)),
    ([, s]) => [s.nom, s.lecture, s.definition, trouverEtape(s.fiche)!.titre],
  );
  const vide = vue === 'formules' ? formules.length === 0 : signes.length === 0;
  /** Une fiche pas encore terminée reste ouverte, mais on prévient que la notion est nouvelle. */
  const provenance = (id: string) => {
    const e = trouverEtape(id)!;
    return (
      <p className="provenance">
        <a href={lienVers(e)}>{typographie(e.titre)}</a>
        {!p.etapes[id]?.terminee && <span className="discret">pas encore étudiée</span>}
      </p>
    );
  };
  return (
    <div className="lecture seule formulaire">
      <h1>Formules et symboles</h1>
      <input
        type="search"
        className="recherche"
        aria-label="Chercher une formule ou un symbole"
        placeholder="Chercher : moyenne, sigma…"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={mots}
        onChange={(e) => changer({ mots: e.target.value })}
      />
      <div className="segments" role="group" aria-label="Que chercher">
        <button type="button" aria-pressed={vue === 'formules'} onClick={() => changer({ vue: 'formules' })}>
          {pluriel(formules.length, 'formule')}
        </button>
        <button type="button" aria-pressed={vue === 'symboles'} onClick={() => changer({ vue: 'symboles' })}>
          {pluriel(signes.length, 'symbole')}
        </button>
      </div>
      <p className="sr" role="status">
        {`${pluriel(formules.length, 'formule')}, ${pluriel(signes.length, 'symbole')}`}
      </p>
      {vide && <p>Rien ici pour « {mots.trim()} ». Essaie un mot plus court, ou regarde dans l’autre liste.</p>}
      {vue === 'formules'
        ? formules.map((f) => (
            <section key={f.latex} className="carte-formule">
              <h2>{typographie(f.nom)}</h2>
              <Formule latex={f.latex} bloc />
              <p className="voix">{typographie(`« ${f.lecture} »`)}</p>
              {provenance(f.fiche)}
            </section>
          ))
        : signes.map(([id, s]) => (
            <section key={id} className="carte-symbole">
              <Formule latex={s.latex} />
              <div>
                <h2>{typographie(s.nom)}</h2>
                <p>{typographie(s.definition)}</p>
                <p className="discret">{typographie(`Se lit « ${s.lecture} ».`)}</p>
                {provenance(s.fiche)}
              </div>
            </section>
          ))}
    </div>
  );
}
