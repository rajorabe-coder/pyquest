// Panneau qui donne la définition d'un symbole touché dans une formule.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { symboles, trouverEtape } from '../contenu/index.ts';
import { Formule } from './Formule.tsx';
import { Icone } from './Icone.tsx';
import { typographie } from './typographie.ts';

let ouvert: string | null = null;
const abonnes = new Set<() => void>();
const changer = (id: string | null) => {
  ouvert = id;
  for (const a of abonnes) a();
};
export const montrerSymbole = (id: string) => changer(id);
export const fermerSymbole = () => changer(null);

export function Definition() {
  const id = useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    () => ouvert,
  );
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!id) return;
    const avant = document.activeElement as HTMLElement | null;
    bouton.current?.focus({ preventScroll: true });
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && fermerSymbole();
    addEventListener('keydown', touche);
    return () => {
      removeEventListener('keydown', touche);
      avant?.focus?.({ preventScroll: true });
    };
  }, [id]);
  const s = id ? symboles[id] : undefined;
  if (!s) return null;
  return (
    <aside className="definition" role="dialog" aria-label={`Symbole : ${s.nom}`}>
      <div className="definition-signe">
        <Formule latex={s.latex} />
      </div>
      <div>
        <h2>{s.nom}</h2>
        <p>{typographie(s.definition)}</p>
        <p className="discret">
          {typographie(`Se lit « ${s.lecture} ». Vu dans la fiche « ${trouverEtape(s.fiche)?.titre} ».`)}
        </p>
      </div>
      <button ref={bouton} type="button" className="bouton-rond" aria-label="Fermer" onClick={fermerSymbole}>
        <Icone nom="fermer" />
      </button>
    </aside>
  );
}
